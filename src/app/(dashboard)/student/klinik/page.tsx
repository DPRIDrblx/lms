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
  AlertCircle,
  Plus,
  Users,
  Beaker,
  User,
  Video,
  Globe,
  Lock,
  Building,
  Search,
  Sparkles,
  UserPlus,
  UserMinus,
  CalendarClock,
  FileText,
  ArrowRight,
  Radio,
  MessageSquare,
} from "lucide-react";
import { CenterLoader } from "@/components/ui/center-loader";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { ClinicChatPanel } from "@/components/klinik/ClinicChatPanel";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import { isOnlineClinic } from "@/lib/clinic-utils";
import { SUBJECT_OPTIONS } from "@/lib/tutoring-topics";

type TabType = "saya" | "publik" | "riwayat";
type ModeFilter = "all" | "online" | "offline";

export default function KlinikTanyaTutorPage() {
  const { profile } = useAuth();
  const router = useRouter();
  const supabase = createClient();

  const [clinics, setClinics] = useState<any[]>([]);
  const [participantsByClinic, setParticipantsByClinic] = useState<Record<string, any[]>>({});
  const [tutors, setTutors] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Tabs
  const [activeTab, setActiveTab] = useState<TabType>("saya");
  const [modeFilter, setModeFilter] = useState<ModeFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [joiningId, setJoiningId] = useState<string | null>(null);

  // Create Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isOnline, setIsOnline] = useState(false);
  const [isPublic, setIsPublic] = useState(false);
  const [maxParticipants, setMaxParticipants] = useState(5);
  const [selectedBranch, setSelectedBranch] = useState("");
  const [selectedTutor, setSelectedTutor] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [studentCount, setStudentCount] = useState(1);
  const [subject, setSubject] = useState("");
  const [topic, setTopic] = useState("");
  const [helpNeeded, setHelpNeeded] = useState("");

  // Detail Modal State
  const [selectedClinic, setSelectedClinic] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<"detail" | "chat">("detail");
  const [ratingHover, setRatingHover] = useState(0);

  // Reschedule Modal State
  const [isRescheduleModalOpen, setIsRescheduleModalOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");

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
        return { error: { message: json.error || "Gagal memproses permintaan klinik" } };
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

      const [clinicApiRes, branchRes, tutorApiRes] = await Promise.all([
        fetch("/api/clinics", { headers: authHeaders })
          .then(async (r) => (r.ok ? r.json() : null))
          .catch(() => null),
        supabase.from("nia_branches").select("*").eq("is_active", true).order("name"),
        fetch("/api/tutors", { headers: authHeaders })
          .then((r) => (r.ok ? r.json() : null))
          .catch(() => null),
      ]);

      if (clinicApiRes && Array.isArray(clinicApiRes.clinics)) {
        setClinics(clinicApiRes.clinics);
        setParticipantsByClinic(clinicApiRes.participantsByClinic || {});
      } else {
        // Fallback direct Supabase query
        const clinicRes = await supabase
          .from("tutor_clinics")
          .select(
            `
            *,
            tutor:profiles!tutor_clinics_tutor_id_fkey(id, full_name, avatar_url, is_nto_available),
            student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
            branch:nia_branches(id, name)
          `
          )
          .order("schedule_date", { ascending: true })
          .order("schedule_time", { ascending: true });

        let clinicRows = clinicRes.data;
        if (clinicRes.error) {
          const simpleClinicRes = await supabase
            .from("tutor_clinics")
            .select(
              `
              *,
              tutor:profiles!tutor_clinics_tutor_id_fkey(id, full_name, avatar_url),
              student:profiles!tutor_clinics_student_id_fkey(id, full_name, avatar_url),
              branch:nia_branches(id, name)
            `
            )
            .order("schedule_date", { ascending: true })
            .order("schedule_time", { ascending: true });
          clinicRows = simpleClinicRes.data;
        }

        if (clinicRows) {
          setClinics(clinicRows);
          const clinicIds = clinicRows.map((c: any) => c.id);
          if (clinicIds.length > 0) {
            const { data: partData, error: partErr } = await supabase
              .from("tutor_clinic_participants")
              .select(
                "id, clinic_id, student_id, rating, created_at, student:profiles!tutor_clinic_participants_student_id_fkey(id, full_name, avatar_url)"
              )
              .in("clinic_id", clinicIds);

            if (!partErr && partData) {
              const grouped: Record<string, any[]> = {};
              partData.forEach((p: any) => {
                if (!grouped[p.clinic_id]) grouped[p.clinic_id] = [];
                grouped[p.clinic_id].push(p);
              });
              setParticipantsByClinic(grouped);
            }
          }
        }
      }

      if (branchRes.data) {
        setBranches(branchRes.data);
        setSelectedBranch((prev) => prev || profile.branch_id || branchRes.data[0]?.id || "");
      }

      if (Array.isArray(tutorApiRes) && tutorApiRes.length > 0) {
        setTutors(tutorApiRes);
      } else {
        const fbRes = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url, is_nto_available")
          .in("role", ["tutor", "guru_les"])
          .order("full_name");

        if (!fbRes.error && fbRes.data && fbRes.data.length > 0) {
          setTutors(
            fbRes.data.map((t: any) => ({
              ...t,
              is_nto_available: Boolean(t.is_nto_available),
            }))
          );
        } else {
          const fbRes2 = await supabase
            .from("profiles")
            .select("id, full_name, avatar_url")
            .in("role", ["tutor", "guru_les"])
            .order("full_name");
          if (fbRes2.data) {
            setTutors(fbRes2.data.map((t: any) => ({ ...t, is_nto_available: false })));
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [profile?.id, profile?.branch_id, supabase, getAuthHeaders]);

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

  // Reset selected tutor when switching Online/Offline if invalid
  useEffect(() => {
    if (isOnline && selectedTutor && !ntoTutors.some((t) => t.id === selectedTutor)) {
      setSelectedTutor("");
    }
  }, [isOnline, selectedTutor, ntoTutors]);

  const getParticipantInfo = useCallback(
    (clinic: any) => {
      const parts = participantsByClinic[clinic.id] || [];
      const uniqueIds = new Set<string>();
      if (clinic.student_id) uniqueIds.add(clinic.student_id);
      parts.forEach((p) => {
        if (p.student_id) uniqueIds.add(p.student_id);
      });
      const currentCount = uniqueIds.size;
      const maxQuota = clinic.is_public
        ? clinic.max_participants || 5
        : clinic.student_count || 1;
      const isOwner = clinic.student_id === profile?.id;
      const myParticipation = parts.find((p) => p.student_id === profile?.id) || null;
      const isJoined = isOwner || Boolean(myParticipation);
      const isFull = clinic.is_public && currentCount >= maxQuota;
      return { parts, currentCount, maxQuota, isOwner, isJoined, myParticipation, isFull };
    },
    [participantsByClinic, profile?.id]
  );

  const stats = useMemo(() => {
    let myActive = 0;
    let publicOpen = 0;
    let onlineCount = 0;
    let completedCount = 0;
    const historyStatuses = new Set(["completed", "rejected", "cancelled", "canceled", "selesai"]);

    clinics.forEach((c) => {
      const info = getParticipantInfo(c);
      const statusLower = (c.status || "").toLowerCase();
      const isHistoryStatus = historyStatuses.has(statusLower);
      const isActiveStatus = !isHistoryStatus;
      if (info.isJoined && isActiveStatus) myActive++;
      if (c.is_public && isActiveStatus) publicOpen++;
      if (isOnlineClinic(c) && isActiveStatus && (info.isJoined || c.is_public)) onlineCount++;
      if (info.isJoined && isHistoryStatus) {
        completedCount++;
      }
    });

    return { myActive, publicOpen, onlineCount, completedCount };
  }, [clinics, getParticipantInfo]);

  const filteredClinics = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const historyStatuses = new Set(["completed", "rejected", "cancelled", "canceled", "selesai"]);
    return clinics.filter((c) => {
      const info = getParticipantInfo(c);
      const statusLower = (c.status || "").toLowerCase();
      const isHistoryStatus = historyStatuses.has(statusLower);
      const isActiveStatus = !isHistoryStatus;

      if (activeTab === "saya") {
        if (!info.isJoined || !isActiveStatus) return false;
      } else if (activeTab === "publik") {
        if (!c.is_public || !isActiveStatus) return false;
      } else if (activeTab === "riwayat") {
        if (!info.isJoined || !isHistoryStatus) return false;
      }

      if (modeFilter === "online" && !isOnlineClinic(c)) return false;
      if (modeFilter === "offline" && isOnlineClinic(c)) return false;

      if (q) {
        const haystack = [
          c.subject,
          c.topic,
          c.tutor?.full_name,
          c.branch?.name,
          c.student?.full_name,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [clinics, activeTab, modeFilter, searchQuery, getParticipantInfo]);

  const handleRequestClinic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;

    if (!isOnline && !selectedBranch) {
      toast.error("Pilih cabang lokasi untuk Klinik Offline.");
      return;
    }
    if (!selectedTutor) {
      toast.error(
        isOnline
          ? "Pilih Tutor yang berstatus NTO Aktif."
          : "Pilih Tutor untuk sesi Klinik."
      );
      return;
    }

    setIsSubmitting(true);

    const chosenBranch = branches.find((b) => b.id === selectedBranch);
    const branchIsOnline =
      chosenBranch &&
      (String(chosenBranch.name || "").toLowerCase().includes("online") ||
        String(chosenBranch.name || "").toLowerCase().includes("nto"));
    const effectiveIsOnline = Boolean(isOnline || branchIsOnline);

    const payload: any = {
      branch_id: isOnline ? null : selectedBranch,
      student_id: profile.id,
      tutor_id: selectedTutor,
      schedule_date: scheduleDate,
      schedule_time: scheduleTime,
      student_count: isPublic ? maxParticipants : studentCount,
      subject,
      topic,
      help_needed: helpNeeded,
      status: "pending",
      is_online: effectiveIsOnline,
      is_public: isPublic,
      max_participants: isPublic ? maxParticipants : studentCount,
      created_by_role: "student",
    };

    let { error } = await supabase.from("tutor_clinics").insert(payload);
    if (error) {
      const apiRes = await postClinicApi({ action: "create", payload });
      error = apiRes.error as any;
    }

    setIsSubmitting(false);

    if (error) {
      toast.error(
        error.message?.includes("column")
          ? "Kolom Klinik Online/Publik belum dimigrasi. Jalankan file clinic-and-nto-enhancements.sql di Supabase SQL Editor."
          : "Gagal mengajukan klinik: " + error.message
      );
      return;
    }

    toast.success(
      isPublic
        ? "Klinik Publik berhasil diajukan! Siswa lain dapat mendaftar setelah disetujui."
        : "Berhasil mengajukan Klinik Tutor!"
    );
    setIsModalOpen(false);
    setIsOnline(false);
    setIsPublic(false);
    setSelectedTutor("");
    setSubject("");
    setTopic("");
    setHelpNeeded("");
    setScheduleDate("");
    setScheduleTime("");
    setStudentCount(1);
    setMaxParticipants(5);
    await fetchData();
  };

  const handleJoinPublicClinic = async (clinic: any) => {
    if (!profile?.id || joiningId) return;
    const info = getParticipantInfo(clinic);
    if (info.isJoined) {
      toast("Anda sudah terdaftar di klinik ini.");
      return;
    }
    if (info.isFull) {
      toast.error("Kuota peserta klinik ini sudah penuh.");
      return;
    }

    setJoiningId(clinic.id);
    let { error } = await supabase.from("tutor_clinic_participants").insert({
      clinic_id: clinic.id,
      student_id: profile.id,
    });
    if (error) {
      const apiRes = await postClinicApi({ action: "join", clinicId: clinic.id });
      error = apiRes.error as any;
    }
    setJoiningId(null);

    if (error) {
      toast.error(
        error.message?.includes("tutor_clinic_participants")
          ? "Tabel peserta klinik belum dibuat. Jalankan clinic-and-nto-enhancements.sql terlebih dahulu."
          : "Gagal mendaftar klinik: " + error.message
      );
      return;
    }

    toast.success(`Berhasil mendaftar ke Klinik ${clinic.subject}!`);
    await fetchData();
    setActiveTab("saya");
  };

  const handleLeavePublicClinic = async (clinic: any) => {
    if (!profile?.id || joiningId) return;
    setJoiningId(clinic.id);
    let { error } = await supabase
      .from("tutor_clinic_participants")
      .delete()
      .eq("clinic_id", clinic.id)
      .eq("student_id", profile.id);
    if (error) {
      const apiRes = await postClinicApi({ action: "leave", clinicId: clinic.id });
      error = apiRes.error as any;
    }
    setJoiningId(null);

    if (error) {
      toast.error("Gagal membatalkan pendaftaran: " + error.message);
      return;
    }

    toast.success("Pendaftaran klinik dibatalkan.");
    await fetchData();
    if (selectedClinic?.id === clinic.id) setIsDetailModalOpen(false);
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClinic) return;
    setIsSubmitting(true);
    let { error } = await supabase
      .from("tutor_clinics")
      .update({
        schedule_date: rescheduleDate,
        schedule_time: rescheduleTime,
        status: "pending",
      })
      .eq("id", selectedClinic.id);

    if (error) {
      const apiRes = await postClinicApi({
        action: "update_clinic",
        clinicId: selectedClinic.id,
        updates: {
          schedule_date: rescheduleDate,
          schedule_time: rescheduleTime,
          status: "pending",
        },
      });
      error = apiRes.error as any;
    }

    setIsSubmitting(false);
    if (error) {
      toast.error("Gagal mengubah jadwal: " + error.message);
    } else {
      toast.success("Jadwal klinik berhasil diubah! Menunggu konfirmasi ulang.");
      setIsRescheduleModalOpen(false);
      await fetchData();
    }
  };

  const handleRateClinic = async (rating: number) => {
    if (!selectedClinic || !profile?.id) return;
    const info = getParticipantInfo(selectedClinic);

    if (info.isOwner) {
      let { error } = await supabase
        .from("tutor_clinics")
        .update({ rating })
        .eq("id", selectedClinic.id);

      if (error) {
        const apiRes = await postClinicApi({
          action: "update_clinic",
          clinicId: selectedClinic.id,
          updates: { rating },
        });
        error = apiRes.error as any;
      }

      if (error) {
        toast.error("Gagal mengirim rating");
      } else {
        toast.success("Terima kasih atas rating Anda!");
        setSelectedClinic((prev: any) => ({ ...prev, rating }));
        setClinics((prev) =>
          prev.map((c) => (c.id === selectedClinic.id ? { ...c, rating } : c))
        );
      }
      return;
    }

    if (info.myParticipation) {
      let { error } = await supabase
        .from("tutor_clinic_participants")
        .update({ rating })
        .eq("id", info.myParticipation.id);

      if (error) {
        const apiRes = await postClinicApi({
          action: "rate_participant",
          participantId: info.myParticipation.id,
          rating,
        });
        error = apiRes.error as any;
      }

      if (error) {
        toast.error("Gagal mengirim rating");
      } else {
        toast.success("Terima kasih atas rating Anda!");
        await fetchData();
      }
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === "approved")
      return (
        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
          Disetujui
        </span>
      );
    if (status === "completed")
      return (
        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700 border border-blue-200">
          Selesai
        </span>
      );
    if (status === "rejected")
      return (
        <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-rose-100 text-rose-700 border border-rose-200">
          Ditolak
        </span>
      );
    return (
      <span className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-amber-100 text-amber-800 border border-amber-200">
        Menunggu
      </span>
    );
  };

  return (
    <div className="min-h-[calc(100vh-100px)] bg-[var(--bg-secondary)] p-4 md:p-8 font-sans pb-24">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Hero Header */}
        <div className="bg-gradient-to-br from-[#0D747E] via-[#108B96] to-indigo-800 rounded-[28px] p-6 sm:p-8 text-white shadow-lg relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-64 h-64 rounded-full bg-white/10 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-black uppercase tracking-wider mb-3">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                Offline Cabang &amp; Online (NTO)
              </div>
              <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
                Klinik Tanya Tutor
              </h1>
              <p className="text-teal-50/90 text-sm sm:text-base font-medium mt-2 leading-relaxed">
                Konsultasi materi bersama Tutor pilihan secara tatap muka atau{" "}
                <strong>Online via NIA Tutoring Online (NTO)</strong>. Buka sebagai{" "}
                <strong>Klinik Publik</strong> atau ikut bergabung ke sesi yang sudah tersedia.
              </p>
            </div>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="shrink-0 bg-white text-[#0D747E] hover:bg-teal-50 h-13 px-6 rounded-2xl font-black text-sm shadow-xl border-0 self-start md:self-center"
            >
              <Plus className="w-5 h-5 mr-2" /> Ajukan Klinik Tutor
            </Button>
          </div>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#108B96] flex items-center justify-center shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Sesi Aktif Saya
              </p>
              <p className="text-xl font-black text-slate-900">{stats.myActive}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Klinik Publik
              </p>
              <p className="text-xl font-black text-slate-900">{stats.publicOpen}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Video className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Klinik Online NTO
              </p>
              <p className="text-xl font-black text-slate-900">{stats.onlineCount}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Sesi Selesai
              </p>
              <p className="text-xl font-black text-slate-900">{stats.completedCount}</p>
            </div>
          </div>
        </div>

        {/* Main Panel: Tabs + Filters + Cards */}
        <div className="bg-white rounded-[24px] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Tabs */}
            <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl overflow-x-auto">
              <button
                type="button"
                onClick={() => setActiveTab("saya")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap",
                  activeTab === "saya"
                    ? "bg-white text-[#108B96] shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Sesi Dipesan ({stats.myActive})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("publik")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap flex items-center gap-1.5",
                  activeTab === "publik"
                    ? "bg-white text-emerald-700 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                <Globe className="w-3.5 h-3.5" />
                Klinik Publik Tersedia ({stats.publicOpen})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("riwayat")}
                className={cn(
                  "px-4 py-2 rounded-xl text-xs sm:text-sm font-black transition-all whitespace-nowrap",
                  activeTab === "riwayat"
                    ? "bg-white text-slate-800 shadow-sm"
                    : "text-slate-500 hover:text-slate-800"
                )}
              >
                Riwayat Sesi ({stats.completedCount})
              </button>
            </div>

            {/* Search & Mode Filter */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                {(
                  [
                    { id: "all", label: "Semua" },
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
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-700"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <div className="relative min-w-[210px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari mapel, topik, tutor..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#108B96]"
                />
              </div>
            </div>
          </div>

          <div className="p-5 sm:p-6 bg-slate-50/50">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-14">
                <CenterLoader size="md" />
              </div>
            ) : filteredClinics.length === 0 ? (
              <div className="text-center py-14 bg-white rounded-2xl border border-dashed border-slate-200">
                <Beaker className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="text-base font-black text-slate-700 mb-1">
                  {activeTab === "publik"
                    ? "Belum Ada Klinik Publik Tersedia"
                    : activeTab === "riwayat"
                    ? "Belum Ada Riwayat Klinik"
                    : "Belum Ada Jadwal Klinik Aktif"}
                </h3>
                <p className="text-xs text-slate-500 max-w-md mx-auto mb-4">
                  {activeTab === "publik"
                    ? "Siswa atau Operator Les dapat membuka Klinik Publik agar peserta lain bisa mendaftar dan belajar bersama."
                    : "Ajukan sesi Klinik Tutor baru atau daftar di tab Klinik Publik Tersedia."}
                </p>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  className="bg-[#108B96] hover:bg-[#0D747E] text-white rounded-xl font-bold text-xs"
                >
                  <Plus className="w-4 h-4 mr-1.5" /> Ajukan Klinik Sekarang
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredClinics.map((clinic) => {
                  const date = new Date(clinic.schedule_date);
                  const info = getParticipantInfo(clinic);
                  const clinicIsOnline = isOnlineClinic(clinic);
                  const canEnterOnline =
                    clinicIsOnline &&
                    (clinic.status === "approved" || clinic.status === "ongoing") &&
                    info.isJoined;
                  const isPendingOnline =
                    clinicIsOnline &&
                    clinic.status === "pending" &&
                    info.isJoined;
                  const myRating = info.isOwner
                    ? clinic.rating
                    : info.myParticipation?.rating;

                  return (
                    <div
                      key={clinic.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col shadow-sm hover:shadow-md hover:border-[#108B96]/40 transition-all"
                    >
                      {/* Top Header / Banner */}
                      <div
                        className={cn(
                          "h-28 relative overflow-hidden p-4 flex flex-col justify-between",
                          clinic.banner_url
                            ? "bg-slate-900"
                            : clinicIsOnline
                            ? "bg-gradient-to-br from-indigo-700 via-blue-700 to-indigo-900"
                            : "bg-gradient-to-br from-[#0F7F89] to-emerald-600"
                        )}
                      >
                        {clinic.banner_url && (
                          <>
                            <img
                              src={clinic.banner_url}
                              alt={clinic.subject}
                              className="absolute inset-0 w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/35 to-black/20" />
                          </>
                        )}

                        <div className="relative z-10 flex items-center justify-between gap-2">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider backdrop-blur-md",
                              clinicIsOnline
                                ? "bg-indigo-500/80 text-white border border-indigo-300/40"
                                : "bg-white/20 text-white border border-white/25"
                            )}
                          >
                            {clinicIsOnline ? (
                              <>
                                <Video className="w-3 h-3" /> Online NTO
                              </>
                            ) : (
                              <>
                                <Building className="w-3 h-3" />{" "}
                                {clinic.branch?.name || "Offline"}
                              </>
                            )}
                          </span>

                          {clinic.is_public ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-400/90 text-emerald-950">
                              <Globe className="w-3 h-3" /> Publik
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black uppercase bg-black/35 text-slate-200">
                              <Lock className="w-3 h-3" /> Privat
                            </span>
                          )}
                        </div>

                        <div className="relative z-10 flex items-end justify-between gap-2">
                          <h3 className="text-white font-black text-lg leading-tight truncate">
                            {clinic.subject}
                          </h3>
                          {getStatusBadge(clinic.status)}
                        </div>
                      </div>

                      {/* Body */}
                      <div className="p-4 flex-1 flex flex-col">
                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          {clinic.created_by_role === "operator_les" && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-purple-100 text-purple-700">
                              Dibuka Operator Les
                            </span>
                          )}
                          {info.isJoined && (
                            <span className="text-[10px] font-black px-2 py-0.5 rounded bg-teal-50 text-[#108B96] border border-teal-100">
                              {info.isOwner ? "Pengaju Sesi" : "Anda Terdaftar"}
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-bold text-slate-800 line-clamp-2 mb-3">
                          {clinic.topic}
                        </p>

                        <div className="space-y-1.5 text-xs font-semibold text-slate-600 mb-4">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {date.toLocaleDateString("id-ID", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </div>
                          <div className="flex items-center gap-2">
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {String(clinic.schedule_time).substring(0, 5)} WIB
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">
                              {clinic.tutor?.full_name || "Menunggu Tutor"}
                            </span>
                          </div>
                        </div>

                        {/* Public Quota Progress */}
                        {clinic.is_public && (
                          <div className="mb-4 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                            <div className="flex items-center justify-between text-[11px] font-bold mb-1">
                              <span className="text-slate-500 flex items-center gap-1">
                                <Users className="w-3.5 h-3.5 text-emerald-600" /> Peserta Terdaftar
                              </span>
                              <span
                                className={cn(
                                  info.isFull ? "text-rose-600" : "text-emerald-700"
                                )}
                              >
                                {info.currentCount} / {info.maxQuota} Siswa
                              </span>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={cn(
                                  "h-full rounded-full transition-all",
                                  info.isFull ? "bg-rose-500" : "bg-emerald-500"
                                )}
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.round((info.currentCount / Math.max(1, info.maxQuota)) * 100)
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}

                        {/* Action Footer */}
                        <div className="mt-auto space-y-2 pt-2 border-t border-slate-100">
                          {canEnterOnline && (
                            <Button
                              onClick={() =>
                                router.push(`/student/klinik/${clinic.id}/online`)
                              }
                              className="w-full bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white rounded-xl h-10 text-xs font-black shadow-md"
                            >
                              <Video className="w-4 h-4 mr-1.5" /> Masuk Teleconference (NTO)
                            </Button>
                          )}

                          {isPendingOnline && (
                            <div
                              className="w-full px-3 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold flex items-center justify-center gap-1.5"
                              title="Tombol Masuk Teleconference aktif setelah Operator Les menyetujui sesi ini"
                            >
                              <Video className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                              <span>Teleconference NTO • Menunggu Persetujuan Operator</span>
                            </div>
                          )}

                          {activeTab === "publik" && !info.isJoined && (
                            <Button
                              disabled={info.isFull || joiningId === clinic.id}
                              onClick={() => handleJoinPublicClinic(clinic)}
                              className={cn(
                                "w-full h-10 rounded-xl text-xs font-black",
                                info.isFull
                                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                                  : "bg-emerald-600 hover:bg-emerald-700 text-white"
                              )}
                            >
                              <UserPlus className="w-4 h-4 mr-1.5" />
                              {info.isFull
                                ? "Kuota Penuh"
                                : joiningId === clinic.id
                                ? "Mendaftar..."
                                : "Daftar Sesi Ini"}
                            </Button>
                          )}

                          <div className="grid grid-cols-2 gap-2">
                            {info.isJoined && (
                              <Button
                                variant="ghost"
                                onClick={() => {
                                  setSelectedClinic(clinic);
                                  setDetailTab("chat");
                                  setRatingHover(0);
                                  setIsDetailModalOpen(true);
                                }}
                                className="border border-teal-200 bg-teal-50/70 hover:bg-teal-100 text-[#0D747E] rounded-xl h-9 text-xs font-black"
                              >
                                <MessageSquare className="w-3.5 h-3.5 mr-1.5" /> Chat Tutor
                              </Button>
                            )}

                            <Button
                              variant="ghost"
                              onClick={() => {
                                setSelectedClinic(clinic);
                                setDetailTab("detail");
                                setRatingHover(0);
                                setIsDetailModalOpen(true);
                              }}
                              className={cn(
                                "border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl h-9 text-xs font-bold",
                                !info.isJoined && "col-span-2"
                              )}
                            >
                              Lihat Detail
                            </Button>

                            {info.isOwner &&
                              (clinic.status === "pending" || clinic.status === "approved") && (
                                <Button
                                  variant="secondary"
                                  onClick={() => {
                                    setSelectedClinic(clinic);
                                    setRescheduleDate(clinic.schedule_date);
                                    setRescheduleTime(
                                      String(clinic.schedule_time).substring(0, 5)
                                    );
                                    setIsRescheduleModalOpen(true);
                                  }}
                                  className="rounded-xl h-9 text-xs font-bold col-span-2"
                                >
                                  Ubah Jadwal
                                </Button>
                              )}

                            {!info.isOwner &&
                              info.myParticipation &&
                              (clinic.status === "pending" || clinic.status === "approved") && (
                                <Button
                                  variant="ghost"
                                  disabled={joiningId === clinic.id}
                                  onClick={() => handleLeavePublicClinic(clinic)}
                                  className="border border-rose-200 text-rose-600 hover:bg-rose-50 rounded-xl h-9 text-xs font-bold col-span-2"
                                >
                                  <UserMinus className="w-3.5 h-3.5 mr-1" /> Keluar dari Sesi
                                </Button>
                              )}

                            {clinic.status === "completed" && !myRating && info.isJoined && (
                              <Button
                                onClick={() => {
                                  setSelectedClinic(clinic);
                                  setDetailTab("detail");
                                  setRatingHover(0);
                                  setIsDetailModalOpen(true);
                                }}
                                className="bg-amber-500 hover:bg-amber-600 text-slate-950 rounded-xl h-9 text-xs font-black col-span-2"
                              >
                                <Star className="w-3.5 h-3.5 mr-1 fill-slate-950" /> Beri Rating Sesi
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* REQUEST CLINIC MODAL */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Ajukan Sesi Klinik Tutor"
          size="xl"
        >
          <form onSubmit={handleRequestClinic} className="space-y-5">
            {/* Mode Selector */}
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
                      ? "border-[#108B96] bg-teal-50/70 shadow-xs"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  )}
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                      !isOnline ? "bg-[#108B96] text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <Building className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-black text-sm text-slate-900">Offline (Tatap Muka)</p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Bertemu langsung dengan Tutor di cabang NIA Tutoring.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setIsOnline(true)}
                  className={cn(
                    "p-4 rounded-2xl border-2 text-left transition-all flex items-start gap-3",
                    isOnline
                      ? "border-indigo-600 bg-indigo-50/70 shadow-xs"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  )}
                >
                  <div
                    className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
                      isOnline ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <Video className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <p className="font-black text-sm text-slate-900">Online (NTO)</p>
                      <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-indigo-600 text-white">
                        {ntoTutors.length} Tutor
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kelas interaktif via NIA Tutoring Online bersama Tutor NTO Aktif.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Public Checkbox */}
            <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 space-y-3">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-emerald-950">
                      Jadikan Klinik Publik (Izinkan siswa lain mendaftar)
                    </span>
                    <Globe className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-emerald-800/80 mt-0.5">
                    Jika dicentang, sesi ini akan tampil di tab{" "}
                    <strong>Klinik Publik Tersedia</strong> sehingga siswa lain bisa ikut bergabung.
                  </p>
                </div>
              </label>

              {isPublic && (
                <div className="pl-7 flex flex-wrap items-center gap-3">
                  <label className="text-xs font-bold text-emerald-900">
                    Kuota Maksimal Peserta:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={25}
                    value={maxParticipants}
                    onChange={(e) =>
                      setMaxParticipants(Math.max(2, Math.min(25, Number(e.target.value) || 2)))
                    }
                    className="w-24 px-3 py-1.5 rounded-xl border border-emerald-300 bg-white text-sm font-black text-emerald-900"
                  />
                  <span className="text-xs text-emerald-700 font-medium">siswa (termasuk Anda)</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {!isOnline && (
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                    Cabang Pelaksanaan
                  </label>
                  <select
                    required={!isOnline}
                    value={selectedBranch}
                    onChange={(e) => setSelectedBranch(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800"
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
                    Pilih Tutor {isOnline ? "(Khusus Status NTO Aktif)" : ""}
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800"
                >
                  <option value="">
                    {isOnline && availableTutors.length === 0
                      ? "-- Belum ada Tutor dengan status NTO Aktif --"
                      : "-- Pilih Tutor --"}
                  </option>
                  {availableTutors.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.full_name}
                      {t.is_nto_available ? " (NTO Online Aktif)" : ""}
                    </option>
                  ))}
                </select>

                {isOnline && availableTutors.length === 0 && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 mt-2 font-medium">
                    Saat ini belum ada Tutor yang mengaktifkan status NTO di Pengaturan Akun mereka.
                    Anda dapat memilih mode Offline atau menghubungi Tutor / Operator Les.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Mata Pelajaran
                </label>
                <input
                  list="clinic-subjects-list"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Contoh: Matematika, Fisika, Bahasa Inggris"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                />
                <datalist id="clinic-subjects-list">
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Topik Pembahasan
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Contoh: Persamaan Kuadrat / Tenses"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                />
              </div>

              <div>
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Tanggal Pelaksanaan
                </label>
                <input
                  type="date"
                  required
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                />
              </div>

              {!isPublic && (
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                    Jumlah Siswa (Privat)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={studentCount}
                    onChange={(e) => setStudentCount(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800"
                  />
                </div>
              )}

              <div className="md:col-span-2">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  Kendala / Pertanyaan Spesifik
                </label>
                <textarea
                  rows={3}
                  value={helpNeeded}
                  onChange={(e) => setHelpNeeded(e.target.value)}
                  placeholder="Jelaskan bagian materi atau soal yang ingin dibahas..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-800"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button
                type="submit"
                loading={isSubmitting}
                disabled={isOnline && availableTutors.length === 0}
                className="bg-[#108B96] hover:bg-[#0D747E] text-white rounded-xl font-black px-6"
              >
                Ajukan Klinik Tutor
              </Button>
            </div>
          </form>
        </Modal>

        {/* DETAIL MODAL */}
        <Modal
          isOpen={isDetailModalOpen}
          onClose={() => setIsDetailModalOpen(false)}
          title="Detail Sesi Klinik Tutor"
          size="xl"
        >
          {selectedClinic &&
            (() => {
              const info = getParticipantInfo(selectedClinic);
              const myRating = info.isOwner
                ? selectedClinic.rating
                : info.myParticipation?.rating;
              const dateObj = new Date(selectedClinic.schedule_date);

              return (
                <div className="space-y-5">
                  <div
                    className={cn(
                      "rounded-2xl p-5 text-white relative overflow-hidden",
                      isOnlineClinic(selectedClinic)
                        ? "bg-gradient-to-br from-indigo-800 to-blue-900"
                        : "bg-gradient-to-br from-[#0D747E] to-emerald-700"
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        {isOnlineClinic(selectedClinic)
                          ? "Online NTO"
                          : `Offline • ${selectedClinic.branch?.name || "Cabang"}`}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-black uppercase">
                        {selectedClinic.is_public ? "Klinik Publik" : "Klinik Privat"}
                      </span>
                      {getStatusBadge(selectedClinic.status)}
                    </div>
                    <h2 className="text-xl font-black">
                      {selectedClinic.subject} — {selectedClinic.topic}
                    </h2>
                    <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-white/90 mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {dateObj.toLocaleDateString("id-ID", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" />
                        {String(selectedClinic.schedule_time).substring(0, 5)} WIB
                      </span>
                      <span className="flex items-center gap-1">
                        <User className="w-3.5 h-3.5" />
                        Tutor: {selectedClinic.tutor?.full_name || "Menunggu Konfirmasi"}
                      </span>
                    </div>

                    {isOnlineClinic(selectedClinic) &&
                      (selectedClinic.status === "approved" ||
                        selectedClinic.status === "ongoing") &&
                      info.isJoined && (
                        <div className="mt-4">
                          <Button
                            onClick={() =>
                              router.push(`/student/klinik/${selectedClinic.id}/online`)
                            }
                            className="bg-white text-indigo-800 hover:bg-indigo-50 rounded-xl font-black text-xs"
                          >
                            <Video className="w-4 h-4 mr-1.5" /> Masuk Teleconference (NTO)
                            <ArrowRight className="w-4 h-4 ml-1.5" />
                          </Button>
                        </div>
                      )}

                    {isOnlineClinic(selectedClinic) &&
                      selectedClinic.status === "pending" &&
                      info.isJoined && (
                        <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-100 text-xs font-bold">
                          <Video className="w-4 h-4 shrink-0" />
                          Ruang Teleconference (NTO) aktif setelah disetujui Operator Les.
                        </div>
                      )}
                  </div>

                  {/* Modal Tabs: Detail vs Persistent Chat */}
                  <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
                    <button
                      type="button"
                      onClick={() => setDetailTab("detail")}
                      className={cn(
                        "flex-1 py-2 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5",
                        detailTab === "detail"
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <FileText className="w-3.5 h-3.5" /> Detail &amp; Peserta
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
                      <MessageSquare className="w-3.5 h-3.5" /> Chat Tutor &amp; Peserta
                    </button>
                  </div>

                  {detailTab === "chat" && profile?.id ? (
                    <ClinicChatPanel
                      clinicId={selectedClinic.id}
                      currentUserId={profile.id}
                      currentUserName={profile.full_name || "Siswa"}
                      canSend={info.isJoined}
                    />
                  ) : (
                    <>
                      {selectedClinic.help_needed && (
                        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
                            Topik / Bantuan yang Diajukan
                          </h4>
                          <p className="text-sm text-slate-700 whitespace-pre-wrap">
                            {selectedClinic.help_needed}
                          </p>
                        </div>
                      )}

                  {/* Participants Section */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Users className="w-4 h-4 text-emerald-600" /> Peserta Sesi (
                        {info.currentCount} / {info.maxQuota})
                      </h4>
                      {selectedClinic.is_public &&
                        !info.isJoined &&
                        (selectedClinic.status === "pending" ||
                          selectedClinic.status === "approved") && (
                          <Button
                            disabled={info.isFull || joiningId === selectedClinic.id}
                            onClick={() => handleJoinPublicClinic(selectedClinic)}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black h-8"
                          >
                            <UserPlus className="w-3.5 h-3.5 mr-1" />
                            {info.isFull ? "Penuh" : "Daftar Sekarang"}
                          </Button>
                        )}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {selectedClinic.student && (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 text-teal-800 border border-teal-200 text-xs font-bold">
                          <User className="w-3.5 h-3.5" />
                          {selectedClinic.student.full_name} (Pengaju)
                        </span>
                      )}
                      {info.parts.map((p) => (
                        <span
                          key={p.id}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold"
                        >
                          <User className="w-3.5 h-3.5" />
                          {p.student?.full_name || "Siswa"}
                        </span>
                      ))}
                      {!selectedClinic.student && info.parts.length === 0 && (
                        <span className="text-xs text-slate-400 italic">
                          Belum ada peserta terdaftar.
                        </span>
                      )}
                    </div>
                  </div>

                  {selectedClinic.clinic_plan && (
                    <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4">
                      <h4 className="text-xs font-black uppercase tracking-wider text-blue-700 mb-1 flex items-center gap-1.5">
                        <BookOpen className="w-4 h-4" /> Rencana Belajar dari Tutor
                      </h4>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {selectedClinic.clinic_plan}
                      </p>
                    </div>
                  )}

                  {selectedClinic.clinic_report && (
                    <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
                      <h4 className="text-xs font-black uppercase tracking-wider text-emerald-700 mb-1 flex items-center gap-1.5">
                        <FileText className="w-4 h-4" /> Laporan Hasil Klinik
                      </h4>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {selectedClinic.clinic_report}
                      </p>
                    </div>
                  )}

                  {/* Rating Section for completed */}
                  {selectedClinic.status === "completed" && info.isJoined && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h4 className="font-black text-amber-900">Penilaian Klinik Tutor</h4>
                        <p className="text-xs text-amber-800 mt-0.5">
                          {myRating
                            ? `Anda memberikan rating ${myRating}/5 bintang.`
                            : "Bagaimana pengalaman Anda di sesi Klinik Tutor ini?"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => {
                          const activeStar = star <= (ratingHover || myRating || 0);
                          return (
                            <button
                              key={star}
                              type="button"
                              disabled={Boolean(myRating)}
                              onMouseEnter={() => !myRating && setRatingHover(star)}
                              onMouseLeave={() => !myRating && setRatingHover(0)}
                              onClick={() => handleRateClinic(star)}
                              className={cn(
                                "p-1 transition-transform",
                                !myRating ? "hover:scale-110" : "cursor-default"
                              )}
                            >
                              <Star
                                className={cn(
                                  "w-8 h-8",
                                  activeStar
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-slate-300"
                                )}
                              />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                    </>
                  )}
                </div>
              );
            })()}
        </Modal>

        {/* RESCHEDULE MODAL */}
        <Modal
          isOpen={isRescheduleModalOpen}
          onClose={() => setIsRescheduleModalOpen(false)}
          title="Ubah Jadwal Klinik Tutor"
          size="md"
        >
          <form onSubmit={handleReschedule} className="space-y-4">
            <p className="text-xs text-slate-500">
              Mengubah jadwal akan mengembalikan status ke <strong>Menunggu</strong> untuk konfirmasi
              ulang dari Tutor / Operator.
            </p>
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
                Tanggal Baru
              </label>
              <input
                type="date"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-wider text-slate-500 mb-1">
                Jam Mulai Baru
              </label>
              <input
                type="time"
                required
                value={rescheduleTime}
                onChange={(e) => setRescheduleTime(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsRescheduleModalOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                loading={isSubmitting}
                className="bg-[#108B96] hover:bg-[#0D747E] text-white rounded-xl font-black"
              >
                <CalendarClock className="w-4 h-4 mr-1.5" /> Simpan Jadwal
              </Button>
            </div>
          </form>
        </Modal>
      </div>
    </div>
  );
}
