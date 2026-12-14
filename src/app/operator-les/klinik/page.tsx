"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { ClinicChatPanel } from "@/components/klinik/ClinicChatPanel";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Calendar,
  User,
  Users,
  BookOpen,
  Building,
  Search,
  Video,
  Globe,
  Lock,
  Plus,
  Trash2,
  Radio,
  Sparkles,
  MessageSquare,
} from "lucide-react";
import { CenterLoader } from "@/components/ui/center-loader";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { isOnlineClinic } from "@/lib/clinic-utils";
import { SUBJECT_OPTIONS } from "@/lib/tutoring-topics";

type StatusFilter = "all" | "pending" | "approved" | "completed" | "rejected";
type ModeFilter = "all" | "online" | "offline";

export default function OperatorKlinikPage() {
  const { profile } = useAuth();
  const supabase = createClient();

  const [clinics, setClinics] = useState<any[]>([]);
  const [participantsByClinic, setParticipantsByClinic] = useState<Record<string, any[]>>({});
  const [tutors, setTutors] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Create Modal State
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isOnline, setIsOnline] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [maxParticipants, setMaxParticipants] = useState(8);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedTutor, setSelectedTutor] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [helpNeeded, setHelpNeeded] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [bannerUrl, setBannerUrl] = useState("");

  // Detail Modal
  const [detailClinic, setDetailClinic] = useState<any>(null);
  const [detailTab, setDetailTab] = useState<"peserta" | "chat">("peserta");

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
        return { error: { message: json.error || "Gagal memproses klinik" } };
      }
      return { data: json, error: null };
    },
    [getAuthHeaders]
  );

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const authHeaders = await getAuthHeaders();

      const [clinicApiRes, branchRes, tutorRes, studentRes] = await Promise.all([
        fetch("/api/clinics", { headers: authHeaders })
          .then(async (r) => (r.ok ? r.json() : null))
          .catch(() => null),
        supabase.from("nia_branches").select("*").eq("is_active", true).order("name"),
        fetch("/api/tutors", { headers: authHeaders })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
        fetch("/api/students", { headers: authHeaders })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      if (clinicApiRes && Array.isArray(clinicApiRes.clinics)) {
        const sorted = [...clinicApiRes.clinics].sort(
          (a: any, b: any) =>
            new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
        );
        setClinics(sorted);
        setParticipantsByClinic(clinicApiRes.participantsByClinic || {});
      } else {
        const clinicRes = await supabase
          .from("tutor_clinics")
          .select(
            `
            *,
            student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
            tutor:profiles!tutor_clinics_tutor_id_fkey(id, full_name, avatar_url),
            branch:nia_branches(id, name)
          `
          )
          .order("created_at", { ascending: false });

        if (clinicRes.data) {
          setClinics(clinicRes.data);
          const ids = clinicRes.data.map((c: any) => c.id);
          if (ids.length > 0) {
            const { data: parts, error: pErr } = await supabase
              .from("tutor_clinic_participants")
              .select(
                "id, clinic_id, student_id, rating, created_at, student:profiles!tutor_clinic_participants_student_id_fkey(id, full_name)"
              )
              .in("clinic_id", ids);

            if (!pErr && parts) {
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

      if (branchRes.data) setBranches(branchRes.data);

      if (Array.isArray(tutorRes) && tutorRes.length > 0) {
        setTutors(tutorRes);
      } else {
        const fbTutorRes = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, is_nto_available")
          .in("role", ["tutor", "guru_les"])
          .order("full_name");

        if (!fbTutorRes.error && fbTutorRes.data && fbTutorRes.data.length > 0) {
          setTutors(
            fbTutorRes.data.map((t: any) => ({
              ...t,
              is_nto_available: Boolean(t.is_nto_available),
            }))
          );
        } else {
          const fbTutorRes2 = await supabase
            .from("profiles")
            .select("id, full_name, avatar_url")
            .in("role", ["tutor", "guru_les"])
            .order("full_name");
          if (fbTutorRes2.data) {
            setTutors(fbTutorRes2.data.map((t: any) => ({ ...t, is_nto_available: false })));
          }
        }
      }

      if (Array.isArray(studentRes) && studentRes.length > 0) {
        setStudents(studentRes);
      } else {
        const { data: fbStudents } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, class_id")
          .in("role", ["student", "sobat_nia"])
          .order("full_name");
        if (fbStudents) setStudents(fbStudents);
      }
    } finally {
      setLoading(false);
    }
  }, [supabase, getAuthHeaders]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const ntoTutors = useMemo(
    () => tutors.filter((t) => Boolean(t.is_nto_available)),
    [tutors]
  );

  const availableTutors = useMemo(
    () => (isOnline ? ntoTutors : tutors),
    [isOnline, ntoTutors, tutors]
  );

  useEffect(() => {
    if (isOnline && selectedTutor && !ntoTutors.some((t) => t.id === selectedTutor)) {
      setSelectedTutor("");
    }
  }, [isOnline, selectedTutor, ntoTutors]);

  const stats = useMemo(() => {
    return {
      pending: clinics.filter((c) => c.status === "pending").length,
      approved: clinics.filter((c) => c.status === "approved").length,
      completed: clinics.filter((c) => c.status === "completed").length,
      online: clinics.filter((c) => isOnlineClinic(c)).length,
      publik: clinics.filter((c) => c.is_public).length,
    };
  }, [clinics]);

  const filteredClinics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return clinics.filter((c) => {
      if (statusFilter !== "all" && c.status !== statusFilter) return false;
      if (modeFilter === "online" && !isOnlineClinic(c)) return false;
      if (modeFilter === "offline" && isOnlineClinic(c)) return false;
      if (q) {
        const text = [
          c.subject,
          c.topic,
          c.student?.full_name,
          c.tutor?.full_name,
          c.branch?.name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [clinics, statusFilter, modeFilter, searchQuery]);

  const handleCreateClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isOnline && !selectedBranch) {
      toast.error("Pilih cabang untuk Klinik Offline.");
      return;
    }
    if (!selectedTutor) {
      toast.error(isOnline ? "Pilih Tutor berstatus NTO Aktif." : "Pilih Tutor pembimbing.");
      return;
    }
    if (!isPublic && !selectedStudent) {
      toast.error("Pilih siswa atau centang Klinik Publik agar siswa bisa mendaftar.");
      return;
    }

    setIsSubmitting(true);
    const chosenBranch = branches.find((b) => b.id === selectedBranch);
    const branchIsOnline =
      chosenBranch &&
      (String(chosenBranch.name || "").toLowerCase().includes("online") ||
        String(chosenBranch.name || "").toLowerCase().includes("nto"));
    const effectiveIsOnline = Boolean(isOnline || branchIsOnline);

    const payload = {
      branch_id: isOnline ? null : selectedBranch,
      student_id: selectedStudent || null,
      tutor_id: selectedTutor,
      schedule_date: scheduleDate,
      schedule_time: scheduleTime,
      student_count: maxParticipants,
      subject,
      topic,
      help_needed: helpNeeded || null,
      status: "approved",
      is_online: effectiveIsOnline,
      is_public: isPublic,
      max_participants: isPublic ? maxParticipants : 1,
      banner_url: bannerUrl.trim() || null,
      created_by_role: "operator_les",
    };
    let { error } = await supabase.from("tutor_clinics").insert(payload);
    if (error) {
      const apiRes = await postClinicApi({ action: "create", payload });
      error = apiRes.error as any;
    }

    setIsSubmitting(false);

    if (error) {
      toast.error(
        error.message?.includes("column") || error.message?.includes("null value")
          ? "Gagal menyimpan: pastikan Anda sudah menjalankan migrasi SQL clinic-and-nto-enhancements.sql."
          : "Gagal membuat Klinik Tutor: " + error.message
      );
      return;
    }

    toast.success("Klinik Tutor berhasil dibuat dan langsung Disetujui!");
    setIsCreateOpen(false);
    setSubject("");
    setTopic("");
    setHelpNeeded("");
    setScheduleDate("");
    setScheduleTime("");
    setSelectedStudent("");
    setSelectedTutor("");
    setBannerUrl("");
    await fetchData();
  };

  const handleUpdateStatus = async (id: string, newStatus: "approved" | "rejected" | "completed") => {
    setUpdatingId(id);
    let { error } = await supabase
      .from("tutor_clinics")
      .update({ status: newStatus })
      .eq("id", id);

    if (error) {
      const apiRes = await postClinicApi({
        action: "update_clinic",
        clinicId: id,
        updates: { status: newStatus },
      });
      error = apiRes.error as any;
    }

    setUpdatingId(null);

    if (error) {
      toast.error("Gagal memperbarui status: " + error.message);
    } else {
      const label =
        newStatus === "approved"
          ? "Disetujui"
          : newStatus === "completed"
          ? "Diselesaikan"
          : "Ditolak";
      toast.success(`Klinik Tutor ${label}`);
      setClinics((prev) => prev.map((c) => (c.id === id ? { ...c, status: newStatus } : c)));
    }
  };

  const handleDeleteClinic = async (id: string) => {
    if (!confirm("Hapus sesi Klinik Tutor ini secara permanen?")) return;
    setUpdatingId(id);
    let { error } = await supabase.from("tutor_clinics").delete().eq("id", id);
    if (error) {
      const apiRes = await postClinicApi({ action: "delete_clinic", clinicId: id });
      error = apiRes.error as any;
    }
    setUpdatingId(null);

    if (error) {
      toast.error("Gagal menghapus klinik: " + error.message);
    } else {
      toast.success("Klinik Tutor dihapus.");
      setClinics((prev) => prev.filter((c) => c.id !== id));
    }
  };

  return (
    <div className="space-y-6 font-sans pb-20">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-black uppercase tracking-wider text-indigo-200 mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Center Klinik Manager
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Manajemen Klinik Tutor
          </h1>
          <p className="text-slate-300 text-sm font-medium mt-1">
            Buat jadwal Klinik Publik/Online (NTO), kelola persetujuan, dan pantau peserta klinik.
          </p>
        </div>

        <Button
          onClick={() => setIsCreateOpen(true)}
          className="bg-indigo-500 hover:bg-indigo-600 text-white rounded-2xl h-12 px-6 font-black shadow-xl shrink-0 self-start md:self-center"
        >
          <Plus className="w-5 h-5 mr-2" /> Buat Klinik Tutor
        </Button>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-amber-600">
            Menunggu Persetujuan
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.pending}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-emerald-600">
            Disetujui / Aktif
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.approved}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
            Online (NTO)
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.online}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs">
          <p className="text-[10px] font-black uppercase tracking-wider text-teal-600">
            Sesi Publik
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.publik}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-xs col-span-2 md:col-span-1">
          <p className="text-[10px] font-black uppercase tracking-wider text-blue-600">
            Selesai
          </p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.completed}</p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "all", label: "Semua" },
              { id: "pending", label: "Menunggu" },
              { id: "approved", label: "Disetujui" },
              { id: "completed", label: "Selesai" },
              { id: "rejected", label: "Ditolak" },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setStatusFilter(t.id)}
              className={cn(
                "px-3.5 py-2 rounded-xl text-xs font-black transition-all",
                statusFilter === t.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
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
                  "px-3 py-1.5 rounded-lg text-xs font-bold",
                  modeFilter === m.id
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-700"
                )}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="relative min-w-[220px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari mapel, topik, siswa, tutor..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
            />
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="py-12 flex justify-center">
          <CenterLoader size="md" />
        </div>
      ) : filteredClinics.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-slate-200">
          <BookOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700">Tidak Ada Data Klinik</h3>
          <p className="text-slate-500 text-sm">
            Belum ada sesi klinik pada filter ini atau klik &ldquo;Buat Klinik Tutor&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filteredClinics.map((clinic) => {
            const parts = participantsByClinic[clinic.id] || [];
            const totalParticipants =
              (clinic.student_id ? 1 : 0) +
              parts.filter((p) => p.student_id !== clinic.student_id).length;
            const maxQuota = clinic.is_public
              ? clinic.max_participants || 5
              : clinic.student_count || 1;

            return (
              <Card key={clinic.id} className="p-6 border border-slate-200 bg-white rounded-2xl">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                  <div className="space-y-3 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider border",
                          clinic.status === "pending"
                            ? "bg-amber-50 text-amber-700 border-amber-200"
                            : clinic.status === "approved"
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : clinic.status === "completed"
                            ? "bg-blue-50 text-blue-700 border-blue-200"
                            : "bg-rose-50 text-rose-700 border-rose-200"
                        )}
                      >
                        {clinic.status === "pending"
                          ? "Menunggu Konfirmasi"
                          : clinic.status === "approved"
                          ? "Disetujui"
                          : clinic.status === "completed"
                          ? "Selesai"
                          : "Ditolak"}
                      </span>

                      <span
                        className={cn(
                          "inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full border",
                          isOnlineClinic(clinic)
                            ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                            : "bg-slate-100 text-slate-700 border-slate-200"
                        )}
                      >
                        {isOnlineClinic(clinic) ? (
                          <>
                            <Video className="w-3.5 h-3.5" /> Online (NTO)
                          </>
                        ) : (
                          <>
                            <Building className="w-3.5 h-3.5" />{" "}
                            {clinic.branch?.name || "Offline Cabang"}
                          </>
                        )}
                      </span>

                      {clinic.is_public ? (
                        <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <Globe className="w-3.5 h-3.5" /> Publik ({totalParticipants}/{maxQuota})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                          <Lock className="w-3 h-3" /> Privat
                        </span>
                      )}

                      {clinic.created_by_role === "operator_les" && (
                        <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                          Dibuat Operator
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-lg font-black text-slate-900">
                        {clinic.subject} — {clinic.topic}
                      </h3>
                      {clinic.help_needed && (
                        <p className="text-slate-600 text-sm mt-1">
                          &ldquo;{clinic.help_needed}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 text-xs font-bold text-slate-600">
                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        <User className="w-4 h-4 text-blue-600 shrink-0" />
                        <div className="truncate">
                          <span className="text-[10px] text-slate-400 block uppercase">
                            Pengaju / Peserta
                          </span>
                          {clinic.student?.full_name || "Sesi Terbuka Publik"}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        <User className="w-4 h-4 text-purple-600 shrink-0" />
                        <div className="truncate">
                          <span className="text-[10px] text-slate-400 block uppercase">Tutor</span>
                          {clinic.tutor?.full_name || "-"}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        <Calendar className="w-4 h-4 text-emerald-600 shrink-0" />
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase">
                            Tanggal
                          </span>
                          {new Date(clinic.schedule_date).toLocaleDateString("id-ID", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 bg-slate-50 px-3 py-2 rounded-xl border border-slate-100">
                        <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                        <div>
                          <span className="text-[10px] text-slate-400 block uppercase">Waktu</span>
                          {String(clinic.schedule_time).substring(0, 5)} WIB
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex lg:flex-col flex-wrap gap-2 shrink-0 justify-end">
                    {clinic.status === "pending" && (
                      <>
                        <Button
                          onClick={() => handleUpdateStatus(clinic.id, "approved")}
                          disabled={updatingId === clinic.id}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs h-9"
                        >
                          <CheckCircle2 className="w-4 h-4 mr-1.5" /> Setujui
                        </Button>
                        <Button
                          variant="danger"
                          onClick={() => handleUpdateStatus(clinic.id, "rejected")}
                          disabled={updatingId === clinic.id}
                          className="font-bold rounded-xl text-xs h-9"
                        >
                          <XCircle className="w-4 h-4 mr-1.5" /> Tolak
                        </Button>
                      </>
                    )}

                    {clinic.status === "approved" && (
                      <Button
                        onClick={() => handleUpdateStatus(clinic.id, "completed")}
                        disabled={updatingId === clinic.id}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs h-9"
                      >
                        <CheckCircle2 className="w-4 h-4 mr-1.5" /> Tandai Selesai
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      onClick={() => {
                        setDetailTab("peserta");
                        setDetailClinic(clinic);
                      }}
                      className="border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-bold h-9"
                    >
                      <Users className="w-4 h-4 mr-1.5" /> Peserta ({totalParticipants})
                    </Button>

                    <Button
                      variant="ghost"
                      onClick={() => {
                        setDetailTab("chat");
                        setDetailClinic(clinic);
                      }}
                      className="border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-[#0D747E] rounded-xl text-xs font-bold h-9"
                    >
                      <MessageSquare className="w-4 h-4 mr-1.5" /> Chat
                    </Button>

                    <Button
                      variant="ghost"
                      disabled={updatingId === clinic.id}
                      onClick={() => handleDeleteClinic(clinic.id)}
                      className="border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl text-xs font-bold h-9"
                    >
                      <Trash2 className="w-4 h-4 mr-1.5" /> Hapus
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* CREATE CLINIC MODAL (OPERATOR LES) */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Buat Jadwal Klinik Tutor Baru"
        size="xl"
      >
        <form onSubmit={handleCreateClinic} className="space-y-5">
          {/* Mode */}
          <div>
            <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-2">
              Mode Pelaksanaan Klinik
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setIsOnline(false)}
                className={cn(
                  "p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3",
                  !isOnline
                    ? "border-slate-900 bg-slate-50"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                <Building className="w-5 h-5 text-slate-700 mt-0.5" />
                <div>
                  <p className="font-black text-sm text-slate-900">Offline (Cabang)</p>
                  <p className="text-xs text-slate-500">Dilaksanakan tatap muka di cabang.</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setIsOnline(true)}
                className={cn(
                  "p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3",
                  isOnline
                    ? "border-indigo-600 bg-indigo-50"
                    : "border-slate-200 hover:border-slate-300"
                )}
              >
                <Video className="w-5 h-5 text-indigo-600 mt-0.5" />
                <div>
                  <p className="font-black text-sm text-slate-900">Online (NTO)</p>
                  <p className="text-xs text-slate-500">
                    Memilih Tutor dengan status NTO Aktif ({ntoTutors.length} tersedia).
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Public Setting */}
          <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-emerald-400 text-emerald-600"
              />
              <div>
                <span className="font-black text-sm text-emerald-950">
                  Klinik Publik (Terbuka untuk pendaftaran siswa)
                </span>
                <p className="text-xs text-emerald-800 mt-0.5">
                  Siswa dapat melihat dan mendaftar langsung ke sesi ini melalui halaman Klinik Tutor
                  mereka.
                </p>
              </div>
            </label>

            {isPublic && (
              <div className="pl-7 flex items-center gap-3">
                <label className="text-xs font-bold text-emerald-900">Kuota Maksimal:</label>
                <input
                  type="number"
                  min={2}
                  max={50}
                  value={maxParticipants}
                  onChange={(e) => setMaxParticipants(Math.max(2, Number(e.target.value) || 2))}
                  className="w-24 px-3 py-1.5 rounded-xl border border-emerald-300 bg-white text-sm font-black"
                />
                <span className="text-xs text-emerald-700 font-medium">siswa</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {!isOnline && (
              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Cabang
                </label>
                <select
                  required={!isOnline}
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  <option value="">-- Pilih Cabang --</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className={cn(isOnline && "md:col-span-2")}>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500">
                  Pilih Tutor {isOnline ? "(NTO Aktif)" : ""}
                </label>
                {isOnline && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                    <Radio className="w-3 h-3" /> {ntoTutors.length} Tutor NTO Aktif
                  </span>
                )}
              </div>
              <select
                required
                value={selectedTutor}
                onChange={(e) => setSelectedTutor(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                <option value="">
                  {isOnline && availableTutors.length === 0
                    ? "-- Belum ada Tutor berstatus NTO Aktif --"
                    : "-- Pilih Tutor --"}
                </option>
                {availableTutors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.full_name}
                    {t.is_nto_available ? " (NTO Aktif)" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Siswa Pengaju / Peserta Awal {isPublic ? "(Opsional jika Publik)" : "(Wajib)"}
              </label>
              <select
                required={!isPublic}
                value={selectedStudent}
                onChange={(e) => setSelectedStudent(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              >
                <option value="">
                  {isPublic ? "-- Terbuka untuk Umum (Tanpa Pengaju Tunggal) --" : "-- Pilih Siswa --"}
                </option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Mata Pelajaran
              </label>
              <input
                list="op-clinic-subjects"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Matematika, IPA, Fisika..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
              <datalist id="op-clinic-subjects">
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Topik Materi
              </label>
              <input
                type="text"
                required
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Contoh: Bedah Soal UTBK / Trigonometri"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Jam Mulai
              </label>
              <input
                type="time"
                required
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                Deskripsi / Catatan Klinik (Opsional)
              </label>
              <textarea
                rows={2}
                value={helpNeeded}
                onChange={(e) => setHelpNeeded(e.target.value)}
                placeholder="Informasi fokus pembahasan atau arahan untuk peserta..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                URL Banner Gambar (Opsional)
              </label>
              <input
                type="url"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button type="button" variant="ghost" onClick={() => setIsCreateOpen(false)}>
              Batal
            </Button>
            <Button
              type="submit"
              loading={isSubmitting}
              disabled={isOnline && availableTutors.length === 0}
              className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black px-6"
            >
              Simpan &amp; Terbitkan Klinik
            </Button>
          </div>
        </form>
      </Modal>

      {/* PARTICIPANTS & CHAT MODAL */}
      <Modal
        isOpen={Boolean(detailClinic)}
        onClose={() => setDetailClinic(null)}
        title="Detail, Peserta & Chat Klinik Tutor"
        size="lg"
      >
        {detailClinic && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200">
              <h3 className="font-black text-slate-900">
                {detailClinic.subject} — {detailClinic.topic}
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Tutor: {detailClinic.tutor?.full_name} •{" "}
                {isOnlineClinic(detailClinic) ? "Online NTO" : detailClinic.branch?.name || "Offline"}
              </p>
            </div>

            <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
              <button
                type="button"
                onClick={() => setDetailTab("peserta")}
                className={cn(
                  "flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5",
                  detailTab === "peserta"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                <Users className="w-3.5 h-3.5" /> Peserta
              </button>
              <button
                type="button"
                onClick={() => setDetailTab("chat")}
                className={cn(
                  "flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5",
                  detailTab === "chat"
                    ? "bg-white text-[#108B96] shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                <MessageSquare className="w-3.5 h-3.5" /> Chat Klinik
              </button>
            </div>

            {detailTab === "chat" && profile?.id ? (
              <ClinicChatPanel
                clinicId={detailClinic.id}
                currentUserId={profile.id}
                currentUserName={profile.full_name || "Operator"}
                canSend={true}
              />
            ) : (
              <div className="space-y-2">
                {detailClinic.student && (
                  <div className="flex items-center justify-between p-3 rounded-xl bg-teal-50 border border-teal-200">
                    <span className="font-bold text-sm text-teal-900">
                      {detailClinic.student.full_name}
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-teal-600 text-white">
                      Pengaju Utama
                    </span>
                  </div>
                )}

                {(participantsByClinic[detailClinic.id] || []).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-white border border-slate-200"
                  >
                    <span className="font-bold text-sm text-slate-800">
                      {p.student?.full_name || "Siswa"}
                    </span>
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                      Terdaftar Publik
                    </span>
                  </div>
                ))}

                {!detailClinic.student &&
                  (participantsByClinic[detailClinic.id] || []).length === 0 && (
                    <p className="text-sm text-slate-400 text-center py-6">
                      Belum ada siswa yang mendaftar ke sesi ini.
                    </p>
                  )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
