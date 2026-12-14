"use client";

import { useAuth } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase";
import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Calendar,
  Clock,
  CheckCircle2,
  Star,
  Users,
  User,
  Image as ImageIcon,
  Edit3,
  Video,
  Globe,
  Lock,
  Building,
  Radio,
  Settings,
  ArrowRight,
  Loader2,
  MessageSquare,
} from "lucide-react";
import { CenterLoader } from "@/components/ui/center-loader";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ClinicChatPanel } from "@/components/klinik/ClinicChatPanel";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const CLINIC_BANNERS = [
  "https://images.unsplash.com/photo-1518152006812-edab29b069ac?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1509228468518-180dd4864904?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=800&q=80",
];

export default function TutorKlinikPage() {
  const { profile, refreshProfile } = useAuth();
  const router = useRouter();
  const supabase = createClient();

  const [clinics, setClinics] = useState<any[]>([]);
  const [participantsByClinic, setParticipantsByClinic] = useState<Record<string, any[]>>({});
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"aktif" | "selesai">("aktif");
  const [modeFilter, setModeFilter] = useState<"all" | "online" | "offline">("all");

  // NTO status
  const [isNtoAvailable, setIsNtoAvailable] = useState(false);
  const [ntoSaving, setNtoSaving] = useState(false);

  // Plan/Report Modal State
  const [selectedClinic, setSelectedClinic] = useState<any>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [clinicPlan, setClinicPlan] = useState("");
  const [clinicReport, setClinicReport] = useState("");
  const [clinicStatus, setClinicStatus] = useState("approved");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Banner Modal
  const [isBannerModalOpen, setIsBannerModalOpen] = useState(false);
  const [bannerUrl, setBannerUrl] = useState("");

  // Chat Modal
  const [chatClinic, setChatClinic] = useState<any>(null);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [supabase]);

  const postClinicApi = useCallback(
    async (body: Record<string, any>) => {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/clinics", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { error: { message: json.error || "Gagal memperbarui klinik" } };
      }
      return { data: json, error: null };
    },
    [getAuthHeaders]
  );

  const fetchData = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);

    try {
      const authHeaders = await getAuthHeaders();

      const [clinicApiRes, ntoRes] = await Promise.all([
        fetch("/api/clinics", { headers: authHeaders })
          .then(async (r) => (r.ok ? r.json() : null))
          .catch(() => null),
        supabase.from("profiles").select("is_nto_available").eq("id", profile.id).single(),
      ]);

      if (!ntoRes.error && ntoRes.data) {
        setIsNtoAvailable(Boolean((ntoRes.data as any).is_nto_available));
      } else {
        setIsNtoAvailable(Boolean(profile.is_nto_available));
      }

      if (clinicApiRes && Array.isArray(clinicApiRes.clinics)) {
        setClinics(clinicApiRes.clinics);
        setParticipantsByClinic(clinicApiRes.participantsByClinic || {});
      } else {
        const clinicRes = await supabase
          .from("tutor_clinics")
          .select(
            `
            *,
            student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
            branch:nia_branches(id, name)
          `
          )
          .eq("tutor_id", profile.id)
          .order("schedule_date", { ascending: true })
          .order("schedule_time", { ascending: true });

        if (clinicRes.data) {
          setClinics(clinicRes.data);
          const ids = clinicRes.data.map((c: any) => c.id);
          if (ids.length > 0) {
            const { data: parts, error: partErr } = await supabase
              .from("tutor_clinic_participants")
              .select(
                "id, clinic_id, student_id, rating, created_at, student:profiles!tutor_clinic_participants_student_id_fkey(id, full_name)"
              )
              .in("clinic_id", ids);

            if (!partErr && parts) {
              const map: Record<string, any[]> = {};
              parts.forEach((p: any) => {
                if (!map[p.clinic_id]) map[p.clinic_id] = [];
                map[p.clinic_id].push(p);
              });
              setParticipantsByClinic(map);
            }
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.id, profile?.is_nto_available, supabase, getAuthHeaders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleNto = async () => {
    if (!profile?.id || ntoSaving) return;
    const nextValue = !isNtoAvailable;
    setNtoSaving(true);
    setIsNtoAvailable(nextValue);

    const { error } = await supabase
      .from("profiles")
      .update({ is_nto_available: nextValue })
      .eq("id", profile.id);

    setNtoSaving(false);

    if (error) {
      setIsNtoAvailable(!nextValue);
      toast.error(
        error.message?.includes("is_nto_available")
          ? "Jalankan migrasi SQL clinic-and-nto-enhancements.sql terlebih dahulu."
          : "Gagal memperbarui status NTO: " + error.message
      );
      return;
    }

    await refreshProfile();
    toast.success(
      nextValue
        ? "Status NTO Aktif! Anda siap menerima Klinik Tutor Online."
        : "Status NTO dinonaktifkan."
    );
  };

  const stats = useMemo(() => {
    const active = clinics.filter((c) => c.status === "pending" || c.status === "approved");
    return {
      active: active.length,
      online: active.filter((c) => c.is_online).length,
      offline: active.filter((c) => !c.is_online).length,
      completed: clinics.filter((c) => c.status === "completed").length,
    };
  }, [clinics]);

  const filteredClinics = useMemo(() => {
    return clinics.filter((c) => {
      if (activeTab === "aktif" && c.status !== "pending" && c.status !== "approved")
        return false;
      if (activeTab === "selesai" && c.status !== "completed" && c.status !== "rejected")
        return false;
      if (modeFilter === "online" && !c.is_online) return false;
      if (modeFilter === "offline" && c.is_online) return false;
      return true;
    });
  }, [clinics, activeTab, modeFilter]);

  const handleApproveClinic = async (clinic: any, enterOnlineAfter = false) => {
    setApprovingId(clinic.id);
    let { error } = await supabase
      .from("tutor_clinics")
      .update({ status: "approved" })
      .eq("id", clinic.id);

    if (error) {
      const apiRes = await postClinicApi({
        action: "update_clinic",
        clinicId: clinic.id,
        updates: { status: "approved" },
      });
      error = apiRes.error as any;
    }

    setApprovingId(null);
    if (error) {
      toast.error("Gagal menyetujui sesi: " + error.message);
      return;
    }

    setClinics((prev) =>
      prev.map((c) => (c.id === clinic.id ? { ...c, status: "approved" } : c))
    );

    if (enterOnlineAfter) {
      toast.success("Sesi disetujui! Memasuki Teleconference (NTO)...");
      router.push(`/tutor/klinik/${clinic.id}/online`);
    } else {
      toast.success("Sesi Klinik disetujui!");
    }
  };

  const handleOpenEdit = (clinic: any) => {
    setSelectedClinic(clinic);
    setClinicPlan(clinic.clinic_plan || "");
    setClinicReport(clinic.clinic_report || "");
    setClinicStatus(clinic.status);
    setIsEditModalOpen(true);
  };

  const handleOpenBanner = (clinic: any) => {
    setSelectedClinic(clinic);
    setBannerUrl(clinic.banner_url || "");
    setIsBannerModalOpen(true);
  };

  const handleSaveBanner = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinic) return;
    setIsSubmitting(true);
    let { error } = await supabase
      .from("tutor_clinics")
      .update({ banner_url: bannerUrl || null })
      .eq("id", selectedClinic.id);

    if (error) {
      const apiRes = await postClinicApi({
        action: "update_clinic",
        clinicId: selectedClinic.id,
        updates: { banner_url: bannerUrl || null },
      });
      error = apiRes.error as any;
    }

    setIsSubmitting(false);
    if (error) {
      toast.error("Gagal memperbarui sampul: " + error.message);
    } else {
      toast.success("Sampul Klinik berhasil diperbarui!");
      setIsBannerModalOpen(false);
      await fetchData();
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinic) return;
    setIsSubmitting(true);
    const updates = {
      clinic_plan: clinicPlan,
      clinic_report: clinicReport,
      status: clinicStatus,
    };
    let { error } = await supabase
      .from("tutor_clinics")
      .update(updates)
      .eq("id", selectedClinic.id);

    if (error) {
      const apiRes = await postClinicApi({
        action: "update_clinic",
        clinicId: selectedClinic.id,
        updates,
      });
      error = apiRes.error as any;
    }

    setIsSubmitting(false);
    if (error) {
      toast.error("Gagal menyimpan perubahan: " + error.message);
    } else {
      toast.success("Rencana dan Laporan Klinik berhasil diperbarui!");
      setIsEditModalOpen(false);
      await fetchData();
    }
  };

  return (
    <div className="space-y-6 font-sans pb-20">
      {/* Header & NTO Toggle Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Klinik Tanya Tutor</h1>
          <p className="text-slate-300 text-sm font-medium mt-1">
            Kelola jadwal Klinik Offline Cabang &amp; Online (NTO), rencana ajar, dan laporan sesi.
          </p>
        </div>

        {/* NTO Inline Switcher */}
        <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
                isNtoAvailable
                  ? "bg-emerald-500/25 text-emerald-300 border border-emerald-400/40"
                  : "bg-white/10 text-slate-300"
              )}
            >
              <Radio className={cn("w-5 h-5", isNtoAvailable && "animate-pulse")} />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-indigo-200">
                Status Klinik Online (NTO)
              </p>
              <p className="text-sm font-black">
                {isNtoAvailable ? "Aktif (Siap NTO)" : "Nonaktif"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={ntoSaving}
              onClick={handleToggleNto}
              className={cn(
                "relative inline-flex h-8 w-16 items-center rounded-full p-1 transition-colors cursor-pointer",
                isNtoAvailable ? "bg-emerald-500" : "bg-slate-600"
              )}
            >
              <span
                className={cn(
                  "inline-flex h-6 w-6 transform items-center justify-center rounded-full bg-white shadow transition-transform",
                  isNtoAvailable ? "translate-x-8" : "translate-x-0"
                )}
              >
                {ntoSaving && <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />}
              </span>
            </button>

            <Link
              href="/tutor/settings"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors"
              title="Buka Pengaturan Akun"
            >
              <Settings className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
            Sesi Aktif
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.active}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-black uppercase tracking-wider text-indigo-600">
            Online (NTO)
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.online}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-black uppercase tracking-wider text-teal-600">
            Offline Cabang
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.offline}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[11px] font-black uppercase tracking-wider text-emerald-600">
            Selesai
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.completed}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 border-b border-slate-200 sm:border-b-0">
          <button
            type="button"
            onClick={() => setActiveTab("aktif")}
            className={cn(
              "px-5 py-2.5 rounded-xl font-black text-sm transition-all",
              activeTab === "aktif"
                ? "bg-[#108B96] text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            )}
          >
            Sesi Mendatang ({stats.active})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("selesai")}
            className={cn(
              "px-5 py-2.5 rounded-xl font-black text-sm transition-all",
              activeTab === "selesai"
                ? "bg-slate-900 text-white shadow-sm"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            )}
          >
            Riwayat Selesai ({stats.completed})
          </button>
        </div>

        <div className="flex items-center gap-1 bg-white border border-slate-200 p-1 rounded-xl self-start sm:self-auto">
          {(
            [
              { id: "all", label: "Semua Mode" },
              { id: "online", label: "Online NTO" },
              { id: "offline", label: "Offline" },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModeFilter(m.id)}
              className={cn(
                "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
                modeFilter === m.id
                  ? "bg-slate-900 text-white"
                  : "text-slate-500 hover:text-slate-800"
              )}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clinic Cards */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <CenterLoader size="md" />
        </div>
      ) : filteredClinics.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700">Tidak Ada Jadwal Klinik</h3>
          <p className="text-slate-500 text-sm">
            {activeTab === "aktif"
              ? "Belum ada jadwal klinik aktif untuk Anda."
              : "Belum ada riwayat klinik selesai."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClinics.map((clinic) => {
            const parts = participantsByClinic[clinic.id] || [];
            const totalParticipants =
              (clinic.student_id ? 1 : 0) +
              parts.filter((p) => p.student_id !== clinic.student_id).length;

            return (
              <Card
                key={clinic.id}
                className="overflow-hidden border border-slate-200 flex flex-col hover:shadow-lg transition-all rounded-2xl bg-white"
              >
                <div
                  className={cn(
                    "h-32 relative flex flex-col justify-between p-4 group",
                    clinic.banner_url
                      ? "bg-slate-900"
                      : clinic.is_online
                      ? "bg-gradient-to-br from-indigo-700 to-blue-900"
                      : "bg-gradient-to-br from-emerald-500 to-teal-700"
                  )}
                >
                  {clinic.banner_url && (
                    <img
                      src={clinic.banner_url}
                      alt={clinic.subject}
                      className="w-full h-full object-cover absolute inset-0"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/15" />

                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-white/20 backdrop-blur-md text-white">
                      {clinic.is_online ? (
                        <>
                          <Video className="w-3 h-3" /> Online NTO
                        </>
                      ) : (
                        <>
                          <Building className="w-3 h-3" /> {clinic.branch?.name || "Offline"}
                        </>
                      )}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {clinic.is_public ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-400 text-emerald-950">
                          <Globe className="w-3 h-3" /> Publik ({totalParticipants}/
                          {clinic.max_participants || 5})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-black/40 text-white">
                          <Lock className="w-3 h-3" /> Privat
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleOpenBanner(clinic)}
                        className="p-1.5 rounded-lg bg-black/50 hover:bg-black/70 text-white"
                        title="Ubah Sampul"
                      >
                        <ImageIcon className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-white font-black text-lg relative z-10 line-clamp-1">
                    {clinic.subject} — {clinic.topic}
                  </h3>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <div className="flex flex-wrap items-center gap-2 mb-3">
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-lg text-[10px] font-black uppercase tracking-wider",
                        clinic.status === "approved"
                          ? "bg-emerald-100 text-emerald-700"
                          : clinic.status === "completed"
                          ? "bg-blue-100 text-blue-700"
                          : clinic.status === "pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-700"
                      )}
                    >
                      {clinic.status === "approved"
                        ? "Disetujui"
                        : clinic.status === "completed"
                        ? "Selesai"
                        : clinic.status === "pending"
                        ? "Menunggu Operator"
                        : "Ditolak"}
                    </span>

                    {clinic.created_by_role === "operator_les" && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-black bg-purple-100 text-purple-700">
                        Dibuat Operator
                      </span>
                    )}

                    {clinic.rating && (
                      <span className="flex items-center gap-1 text-xs font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-lg">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                        {clinic.rating}
                      </span>
                    )}
                  </div>

                  {clinic.help_needed && (
                    <p className="text-slate-600 text-xs font-medium mb-4 bg-slate-50 p-3 rounded-xl border border-slate-100 line-clamp-2">
                      &ldquo;{clinic.help_needed}&rdquo;
                    </p>
                  )}

                  <div className="space-y-2 text-xs font-semibold text-slate-600 mb-4 flex-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      {new Date(clinic.schedule_date).toLocaleDateString("id-ID", {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400" />
                      {String(clinic.schedule_time).substring(0, 5)} WIB
                    </div>
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-slate-400" />
                      <span className="truncate">
                        {clinic.student?.full_name || "Sesi Terbuka Publik"}
                      </span>
                    </div>
                    {clinic.is_public && (
                      <div className="flex items-center gap-2">
                        <Users className="w-4 h-4 text-emerald-500" />
                        <span>
                          {totalParticipants} peserta terdaftar
                          {parts.length > 0 &&
                            ` (${parts
                              .slice(0, 2)
                              .map((p) => p.student?.full_name)
                              .filter(Boolean)
                              .join(", ")}${parts.length > 2 ? "..." : ""})`}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 pt-3 border-t border-slate-100">
                    {clinic.is_online &&
                      clinic.status !== "completed" &&
                      clinic.status !== "rejected" && (
                        clinic.status === "pending" ? (
                          <Button
                            onClick={() => handleApproveClinic(clinic, true)}
                            disabled={approvingId === clinic.id}
                            className="w-full bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl h-10 text-xs font-black shadow-md"
                          >
                            <Video className="w-4 h-4 mr-1.5" />
                            {approvingId === clinic.id
                              ? "Menyetujui..."
                              : "Setujui & Masuk Teleconference (NTO)"}
                            <ArrowRight className="w-4 h-4 ml-1.5" />
                          </Button>
                        ) : (
                          <Button
                            onClick={() => router.push(`/tutor/klinik/${clinic.id}/online`)}
                            className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl h-10 text-xs font-black shadow-md"
                          >
                            <Video className="w-4 h-4 mr-1.5" /> Masuk Teleconference (NTO)
                            <ArrowRight className="w-4 h-4 ml-1.5" />
                          </Button>
                        )
                      )}

                    {!clinic.is_online && clinic.status === "pending" && (
                      <Button
                        onClick={() => handleApproveClinic(clinic, false)}
                        disabled={approvingId === clinic.id}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl h-9 text-xs font-black"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1.5" />
                        {approvingId === clinic.id ? "Menyetujui..." : "Setujui Jadwal Klinik"}
                      </Button>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        onClick={() => {
                          setChatClinic(clinic);
                          setIsChatModalOpen(true);
                        }}
                        variant="ghost"
                        className="border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-[#0D747E] font-black rounded-xl h-10 text-xs"
                      >
                        <MessageSquare className="w-4 h-4 mr-1.5" /> Chat Siswa
                      </Button>

                      <Button
                        onClick={() => handleOpenEdit(clinic)}
                        variant={clinic.status === "completed" ? "ghost" : "secondary"}
                        className="font-bold rounded-xl h-10 text-xs border border-slate-200"
                      >
                        <Edit3 className="w-4 h-4 mr-1.5" />
                        {clinic.status === "completed" ? "Laporan" : "Rencana"}
                      </Button>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Plan & Report Edit Modal */}
      <Modal
        isOpen={isEditModalOpen}
        onClose={() => setIsEditModalOpen(false)}
        title="Rencana & Laporan Klinik Tutor"
        size="xl"
      >
        {selectedClinic && (
          <form onSubmit={handleSaveEdit} className="space-y-5">
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-black text-slate-900">
                  {selectedClinic.subject} — {selectedClinic.topic}
                </h4>
                <span className="text-xs font-bold text-slate-500">
                  {selectedClinic.is_online ? "Online NTO" : selectedClinic.branch?.name || "Offline"}
                </span>
              </div>
              {selectedClinic.help_needed && (
                <p className="text-xs text-slate-600">
                  Catatan: &ldquo;{selectedClinic.help_needed}&rdquo;
                </p>
              )}
              {(participantsByClinic[selectedClinic.id] || []).length > 0 && (
                <div className="pt-2 border-t border-slate-200/70">
                  <p className="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                    Peserta Terdaftar
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(participantsByClinic[selectedClinic.id] || []).map((p) => (
                      <span
                        key={p.id}
                        className="px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700"
                      >
                        {p.student?.full_name || "Siswa"}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Rencana Klinik (Pra-Sesi)
              </label>
              <textarea
                rows={3}
                value={clinicPlan}
                onChange={(e) => setClinicPlan(e.target.value)}
                placeholder="Tuliskan rencana pembahasan atau metode pengajaran..."
                className="w-full p-3.5 rounded-2xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Laporan Hasil Klinik (Pasca-Sesi)
              </label>
              <textarea
                rows={4}
                value={clinicReport}
                onChange={(e) => setClinicReport(e.target.value)}
                placeholder="Tuliskan ringkasan materi, pemahaman peserta, dan tindak lanjut..."
                className="w-full p-3.5 rounded-2xl border border-slate-200 bg-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Status Sesi Klinik
              </label>
              <select
                value={clinicStatus}
                onChange={(e) => setClinicStatus(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 bg-white font-bold text-sm"
              >
                <option value="approved">Aktif / Disetujui</option>
                <option value="completed">Selesai (Minta Penilaian Siswa)</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsEditModalOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                loading={isSubmitting}
                className="bg-[#108B96] hover:bg-[#0D747E] text-white rounded-xl font-black px-6"
              >
                Simpan Perubahan
              </Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Banner Modal */}
      <Modal
        isOpen={isBannerModalOpen}
        onClose={() => setIsBannerModalOpen(false)}
        title="Pilih Sampul Klinik Tutor"
        size="lg"
      >
        <form onSubmit={handleSaveBanner} className="space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {CLINIC_BANNERS.map((url, idx) => (
              <button
                type="button"
                key={idx}
                onClick={() => setBannerUrl(url)}
                className={cn(
                  "h-24 rounded-xl overflow-hidden border-2 relative transition-all",
                  bannerUrl === url
                    ? "border-indigo-600 ring-2 ring-indigo-300"
                    : "border-slate-200 hover:border-slate-400"
                )}
              >
                <img src={url} alt={`Preset ${idx + 1}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Atau Masukkan URL Gambar Sendiri
            </label>
            <input
              type="url"
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setIsBannerModalOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
            >
              Simpan Sampul
            </Button>
          </div>
        </form>
      </Modal>

      {/* Persistent Chat Modal */}
      <Modal
        isOpen={isChatModalOpen}
        onClose={() => setIsChatModalOpen(false)}
        title="Chat Klinik Tutor"
        size="lg"
      >
        {chatClinic && profile?.id && (
          <div className="space-y-4">
            <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-black uppercase tracking-wider text-indigo-300">
                  {chatClinic.is_online ? "Online NTO" : chatClinic.branch?.name || "Offline"}
                </p>
                <h4 className="font-black text-base">
                  {chatClinic.subject} — {chatClinic.topic}
                </h4>
                <p className="text-xs text-slate-300 mt-0.5">
                  Siswa: {chatClinic.student?.full_name || "Sesi Terbuka Publik"}
                </p>
              </div>
              {chatClinic.is_online &&
                chatClinic.status !== "completed" &&
                chatClinic.status !== "rejected" && (
                  <Button
                    onClick={() => {
                      setIsChatModalOpen(false);
                      if (chatClinic.status === "pending") {
                        handleApproveClinic(chatClinic, true);
                      } else {
                        router.push(`/tutor/klinik/${chatClinic.id}/online`);
                      }
                    }}
                    className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-xl text-xs font-black shrink-0"
                  >
                    <Video className="w-4 h-4 mr-1.5" />
                    {chatClinic.status === "pending"
                      ? "Setujui & Masuk Teleconference"
                      : "Masuk Teleconference (NTO)"}
                  </Button>
                )}
            </div>

            <ClinicChatPanel
              clinicId={chatClinic.id}
              currentUserId={profile.id}
              currentUserName={profile.full_name || "Tutor"}
              canSend={true}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
