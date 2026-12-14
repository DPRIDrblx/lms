"use client";

import { useAuth } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase";
import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import {
  Calendar,
  Clock,
  CheckCircle2,
  ChevronRight,
  Star,
  Link2,
  KeyRound,
  FileText,
  Archive,
  Trophy,
  BookOpen,
  PlayCircle,
  Search,
  User,
  MapPin,
  Video,
  Award,
  ExternalLink,
  Sparkles,
  Target,
  StickyNote,
} from "lucide-react";
import { CenterLoader } from "@/components/ui/center-loader";
import { Card } from "@/components/ui/card";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import { SessionLeaderboard } from "@/components/student/SessionLeaderboard";
import toast from "react-hot-toast";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";
import { parseTopics } from "@/lib/tutoring-topics";

interface SessionStats {
  myStars: number;
  myRank: number | null;
  totalRanked: number;
  topThree: Array<{ id: string; name: string; stars: number }>;
}

export default function ArsipLesPage() {
  const { profile, isCenterStudent } = useAuth();
  const { uiMode } = useTheme();
  const supabase = createClient();

  const [schedules, setSchedules] = useState<any[]>([]);
  const [attendances, setAttendances] = useState<Record<string, any>>({});
  const [activitiesBySchedule, setActivitiesBySchedule] = useState<Record<string, any[]>>({});
  const [submissionsByPackage, setSubmissionsByPackage] = useState<Record<string, any>>({});
  const [sessionStats, setSessionStats] = useState<Record<string, SessionStats>>({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal State
  const [selectedSchedule, setSelectedSchedule] = useState<any>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"materi" | "aktivitas" | "peringkat">("materi");
  const [ratingHover, setRatingHover] = useState(0);

  const fetchData = useCallback(async () => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const safeSelectSchedules = async (applyFilter: (q: any) => any): Promise<any[]> => {
        const selects = [
          "*, tutor:tutor_id(full_name, avatar_url), branch:branch_id(name), room:room_id(room_number)",
          "*, tutor:tutor_id(full_name, avatar_url), branch:branch_id(name)",
          "*",
        ];

        for (const sel of selects) {
          try {
            const q = applyFilter(supabase.from("center_schedules").select(sel));
            const { data, error } = await q;
            if (!error && Array.isArray(data)) {
              return data;
            }
          } catch {
            // try simpler select
          }
        }
        return [];
      };

      // Always fetch student's attendances first so even old sessions from previous classes appear
      const { data: allStudentAttData } = await supabase
        .from("center_schedule_attendances")
        .select("*")
        .eq("student_id", profile.id);

      const mergedMap = new Map<string, any>();

      if (profile.class_id) {
        const [byTarget, byClass] = await Promise.all([
          safeSelectSchedules((q) =>
            q.contains("target_class_ids", [profile.class_id]).order("schedule_time", { ascending: false })
          ),
          safeSelectSchedules((q) =>
            q.eq("class_id", profile.class_id).order("schedule_time", { ascending: false })
          ),
        ]);
        [...byTarget, ...byClass].forEach((s) => {
          if (s?.id) mergedMap.set(s.id, s);
        });
      }

      const attendedIds: string[] = Array.from(
        new Set<string>(
          ((allStudentAttData || []) as any[])
            .map((a) => a?.schedule_id)
            .filter((v): v is string => typeof v === "string" && v.length > 0)
        )
      ).filter((id) => !mergedMap.has(id));

      if (attendedIds.length > 0) {
        const byAttendance = await safeSelectSchedules((q) =>
          q.in("id", attendedIds).order("schedule_time", { ascending: false })
        );
        byAttendance.forEach((s) => {
          if (s?.id) mergedMap.set(s.id, s);
        });
      }

      let schedData = Array.from(mergedMap.values()).sort(
        (a, b) => new Date(b.schedule_time).getTime() - new Date(a.schedule_time).getTime()
      );

      // Hydrate missing tutor/branch metadata if fallback plain select(*) was triggered
      const needsTutorHydrate = schedData.some((s) => s.tutor_id && !s.tutor?.full_name);
      const needsBranchHydrate = schedData.some((s) => s.branch_id && !s.branch?.name);

      if (needsTutorHydrate || needsBranchHydrate) {
        const { data: sessionData } = await supabase.auth.getSession();
        const authHeaders: Record<string, string> = sessionData?.session?.access_token
          ? { Authorization: `Bearer ${sessionData.session.access_token}` }
          : {};

        const tutorMap = new Map<string, any>();
        if (needsTutorHydrate) {
          const tutorList = await fetch("/api/tutors", { headers: authHeaders })
            .then((r) => (r.ok ? r.json() : []))
            .catch(() => []);
          if (Array.isArray(tutorList)) {
            tutorList.forEach((t: any) => tutorMap.set(t.id, t));
          }
        }

        const branchMap = new Map<string, any>();
        if (needsBranchHydrate) {
          const { data: branches } = await supabase.from("nia_branches").select("id, name");
          (branches || []).forEach((b: any) => branchMap.set(b.id, b));
        }

        schedData = schedData.map((s) => ({
          ...s,
          tutor: s.tutor || (s.tutor_id ? tutorMap.get(s.tutor_id) || null : null),
          branch: s.branch || (s.branch_id ? branchMap.get(s.branch_id) || null : null),
        }));
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const filtered = schedData.filter((s: any) => {
        const statusLower = (s.status || "").toLowerCase();
        return (
          new Date(s.schedule_time) < today ||
          statusLower === "completed" ||
          statusLower === "selesai"
        );
      });

      setSchedules(filtered);

      const scheduleIds = filtered.map((s: any) => s.id);
      if (scheduleIds.length === 0) {
        setLoading(false);
        return;
      }

      const attMap: Record<string, any> = {};
      (allStudentAttData || []).forEach((a: any) => {
        attMap[a.schedule_id] = a;
      });
      setAttendances(attMap);

      const { data: actData } = await supabase
        .from("session_cbt_packages")
        .select("*")
        .in("schedule_id", scheduleIds)
        .in("status", ["active", "ended"])
        .order("created_at", { ascending: true });

      const actMap: Record<string, any[]> = {};
      const allPackageIds: string[] = [];
      (actData || []).forEach((pkg: any) => {
        if (!actMap[pkg.schedule_id]) actMap[pkg.schedule_id] = [];
        actMap[pkg.schedule_id].push(pkg);
        allPackageIds.push(pkg.id);
      });
      setActivitiesBySchedule(actMap);

      if (allPackageIds.length > 0) {
        const { data: subData } = await supabase
          .from("session_cbt_submissions")
          .select("*")
          .eq("student_id", profile.id)
          .in("package_id", allPackageIds);

        if (subData) {
          const subMap: Record<string, any> = {};
          subData.forEach((sub: any) => {
            subMap[sub.package_id] = sub;
          });
          setSubmissionsByPackage(subMap);
        }
      }

      // Fetch stars & session rank per schedule using the same RPC as SessionLeaderboard
      const statsEntries = await Promise.all(
        scheduleIds.map(async (schedId: string) => {
          const { data: rpcData, error: rpcError } = await supabase.rpc(
            "get_session_stars_leaderboard",
            { p_schedule_id: schedId }
          );

          let ranked: Array<{ id: string; name: string; stars: number }> = [];
          if (!rpcError && rpcData) {
            ranked = rpcData
              .map((row: any) => ({
                id: row.student_id,
                name: row.full_name || "Siswa",
                stars: Number(row.stars) || 0,
              }))
              .sort((a: any, b: any) => b.stars - a.stars);
          } else {
            const { data: fbStars } = await supabase
              .from("student_stars")
              .select("student_id, stars, profiles!student_stars_student_id_fkey(full_name)")
              .eq("schedule_id", schedId)
              .order("stars", { ascending: false });

            if (fbStars) {
              ranked = fbStars.map((row: any) => ({
                id: row.student_id,
                name: row.profiles?.full_name || "Siswa",
                stars: Number(row.stars) || 0,
              }));
            }
          }

          const idx = ranked.findIndex((r) => r.id === profile.id);
          const myEntry = idx >= 0 ? ranked[idx] : null;
          return [
            schedId,
            {
              myStars: myEntry ? myEntry.stars : 0,
              myRank: idx >= 0 ? idx + 1 : null,
              totalRanked: ranked.length,
              topThree: ranked.slice(0, 3),
            } as SessionStats,
          ] as const;
        })
      );

      setSessionStats(Object.fromEntries(statsEntries));
    } finally {
      setLoading(false);
    }
  }, [profile?.id, profile?.class_id, supabase]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleOpenSchedule = (
    schedule: any,
    tab: "materi" | "aktivitas" | "peringkat" = "materi"
  ) => {
    setSelectedSchedule(schedule);
    setActiveTab(tab);
    setRatingHover(0);
    setIsModalOpen(true);
  };

  const handleRate = async (rating: number) => {
    if (!selectedSchedule) return;
    const attendance = attendances[selectedSchedule.id];
    if (!attendance || attendance.rating) return;

    const { error } = await supabase
      .from("center_schedule_attendances")
      .update({ rating })
      .eq("id", attendance.id);

    if (error) {
      toast.error("Gagal mengirim rating");
    } else {
      toast.success("Terima kasih atas penilaianmu!");
      setAttendances((prev) => ({
        ...prev,
        [selectedSchedule.id]: { ...attendance, rating },
      }));
    }
  };

  const summary = useMemo(() => {
    let attendedCount = 0;
    let totalStars = 0;
    let podiumCount = 0;
    let totalActivitiesDone = 0;

    schedules.forEach((s) => {
      const att = attendances[s.id];
      if (att && att.status !== "absen" && att.status !== "izin") attendedCount++;
      const st = sessionStats[s.id];
      if (st) {
        totalStars += st.myStars;
        if (st.myRank !== null && st.myRank <= 3) podiumCount++;
      }
      const acts = activitiesBySchedule[s.id] || [];
      acts.forEach((a) => {
        if (submissionsByPackage[a.id]) totalActivitiesDone++;
      });
    });

    return {
      totalSessions: schedules.length,
      attendedCount,
      totalStars,
      podiumCount,
      totalActivitiesDone,
    };
  }, [schedules, attendances, sessionStats, activitiesBySchedule, submissionsByPackage]);

  const filteredSchedules = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return schedules;
    return schedules.filter(
      (s) =>
        s.title?.toLowerCase().includes(q) ||
        s.topic?.toLowerCase().includes(q) ||
        s.subtopic?.toLowerCase().includes(q) ||
        s.tutor?.full_name?.toLowerCase().includes(q)
    );
  }, [schedules, searchQuery]);

  if (!isCenterStudent) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <Archive className="w-16 h-16 text-slate-300 mb-4" />
        <h2 className="text-2xl font-black text-slate-800 mb-2">Akses Ditolak</h2>
        <p className="text-slate-500 font-bold max-w-md">
          Halaman ini khusus untuk siswa Center (7E, 8E, 9E).
        </p>
      </div>
    );
  }

  return (
    <div
      className={cn(
        "min-h-[calc(100vh-100px)]",
        uiMode === "clean" ? "bg-[var(--bg-secondary)] p-4 md:p-8 space-y-6" : ""
      )}
    >
      <div className="max-w-6xl mx-auto space-y-6 font-sans pb-20">
        {uiMode === "clean" ? (
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h1 className="text-[28px] font-black text-slate-800 tracking-tight">
                Riwayat &amp; Arsip Les
              </h1>
              <p className="text-sm font-medium text-slate-500 mt-1">
                Lihat materi, aktivitas kelas, perolehan bintang, dan peringkat Anda di setiap sesi.
              </p>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari sesi, topik, atau tutor..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#108B96]"
              />
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-8 text-white relative overflow-hidden shadow-lg mb-6">
            <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -mr-20 -mt-20" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-center gap-5">
                <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center shrink-0 backdrop-blur-sm border border-white/20">
                  <Archive className="w-8 h-8 text-amber-300" />
                </div>
                <div>
                  <h1 className="text-2xl md:text-3xl font-black tracking-tight">
                    Riwayat &amp; Arsip Les
                  </h1>
                  <p className="text-slate-300 font-medium text-sm md:text-base mt-1">
                    Pantau bintang, peringkat sesi, materi, dan hasil aktivitas belajarmu.
                  </p>
                </div>
              </div>
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari sesi, topik, tutor..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-sm font-semibold text-white placeholder:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
            </div>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#108B96] flex items-center justify-center shrink-0">
              <Archive className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Total Sesi
              </p>
              <p className="text-xl font-black text-slate-800">{summary.totalSessions}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Kehadiran
              </p>
              <p className="text-xl font-black text-slate-800">{summary.attendedCount}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Bintang Diperoleh
              </p>
              <p className="text-xl font-black text-slate-800">{summary.totalStars}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                Masuk Top 3
              </p>
              <p className="text-xl font-black text-slate-800">{summary.podiumCount} Sesi</p>
            </div>
          </div>
        </div>

        {/* Archive List */}
        {uiMode === "clean" ? (
          <div className="bg-white rounded-[20px] shadow-sm border border-slate-200 overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <span className="text-[#108B96] font-black text-sm">
                Riwayat Sesi ({filteredSchedules.length})
              </span>
              <span className="text-xs font-semibold text-slate-400">
                Klik sesi untuk melihat materi, aktivitas &amp; peringkat
              </span>
            </div>

            <div className="p-5 sm:p-6 bg-slate-50/50">
              {loading ? (
                <div className="flex flex-col justify-center items-center py-12">
                  <CenterLoader size="md" />
                </div>
              ) : filteredSchedules.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredSchedules.map((schedule) => {
                    const date = new Date(schedule.schedule_time);
                    const att = attendances[schedule.id];
                    const isAttended = !!att && att.status !== "absen" && att.status !== "izin";
                    const stats = sessionStats[schedule.id] || {
                      myStars: 0,
                      myRank: null,
                      totalRanked: 0,
                      topThree: [],
                    };
                    const acts = activitiesBySchedule[schedule.id] || [];
                    const doneCount = acts.filter((a) => submissionsByPackage[a.id]).length;

                    return (
                      <div
                        key={schedule.id}
                        onClick={() => handleOpenSchedule(schedule, "materi")}
                        className="bg-white rounded-[18px] border border-slate-200 overflow-hidden flex flex-col sm:flex-row cursor-pointer hover:border-[#108B96]/50 hover:shadow-md transition-all group"
                      >
                        <div className="w-full sm:w-26 p-5 flex flex-row sm:flex-col items-center justify-center shrink-0 gap-2 border-b sm:border-b-0 sm:border-r border-slate-100 bg-slate-50 text-slate-500 group-hover:bg-teal-50 group-hover:text-[#108B96] transition-colors">
                          <span className="text-[11px] font-bold uppercase tracking-wider">
                            {date.toLocaleDateString("id-ID", { month: "short" })}
                          </span>
                          <span className="text-3xl sm:text-[32px] font-black leading-none">
                            {date.getDate()}
                          </span>
                          <span className="text-[10px] font-bold opacity-75">
                            {date.getFullYear()}
                          </span>
                        </div>

                        <div className="p-5 flex-1 flex flex-col min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1.5">
                            <h3 className="text-[16px] font-black text-slate-800 leading-snug group-hover:text-[#108B96] transition-colors line-clamp-2">
                              {schedule.title}
                            </h3>
                            {schedule.is_online && (
                              <span className="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black">
                                <Video className="w-3 h-3" /> NTO
                              </span>
                            )}
                          </div>

                          <p className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5 truncate">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {schedule.tutor?.full_name || "Tutor"}
                            <span className="mx-1">•</span>
                            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            {date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}{" "}
                            WIB
                          </p>

                          {schedule.topic && (() => {
                            const topics = parseTopics(schedule.topic);
                            return (
                              <div className="mb-3 bg-indigo-50/70 border border-indigo-100 rounded-xl px-3 py-2">
                                {topics.length > 1 ? (
                                  <div className="flex flex-wrap items-center gap-1">
                                    <span className="text-[10px] font-black uppercase text-indigo-700 mr-1">
                                      Materi ({topics.length}):
                                    </span>
                                    {topics.slice(0, 3).map((t, i) => (
                                      <span
                                        key={i}
                                        className="px-2 py-0.5 rounded-md bg-white border border-indigo-200 text-indigo-800 text-[10px] font-bold"
                                      >
                                        {t}
                                      </span>
                                    ))}
                                    {topics.length > 3 && (
                                      <span className="text-[10px] font-black text-indigo-600">
                                        +{topics.length - 3} lagi
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <p className="text-[11px] font-black text-indigo-800 truncate">
                                    Materi: {topics[0] || schedule.topic}
                                  </p>
                                )}
                                {schedule.subtopic && (
                                  <p className="text-[11px] text-indigo-600/90 font-medium truncate mt-0.5">
                                    {schedule.subtopic}
                                  </p>
                                )}
                              </div>
                            );
                          })()}

                          {/* Stars, Rank & Activities Pills */}
                          <div className="flex flex-wrap items-center gap-1.5 mt-auto pt-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200">
                              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                              {stats.myStars} Bintang
                            </span>

                            {stats.myRank !== null ? (
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 text-[11px] font-black px-2.5 py-1 rounded-lg border",
                                  stats.myRank <= 3
                                    ? "bg-indigo-600 text-white border-indigo-600"
                                    : "bg-indigo-50 text-indigo-700 border-indigo-200"
                                )}
                              >
                                <Trophy className="w-3.5 h-3.5" />
                                Peringkat #{stats.myRank}
                                <span className="opacity-75 font-bold">/{stats.totalRanked}</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500">
                                <Trophy className="w-3 h-3" /> Belum Peringkat
                              </span>
                            )}

                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-100">
                              <PlayCircle className="w-3.5 h-3.5" />
                              {acts.length > 0
                                ? `${doneCount}/${acts.length} Aktivitas`
                                : "0 Aktivitas"}
                            </span>

                            {isAttended ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100">
                                <CheckCircle2 className="w-3 h-3" /> Hadir
                              </span>
                            ) : att?.status === "izin" ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-100">
                                Izin
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100">
                                <KeyRound className="w-3 h-3" /> Tidak Hadir
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-16 bg-white rounded-[20px] border border-dashed border-slate-200">
                  <Archive className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-[17px] font-bold text-slate-700 mb-1">Arsip Kosong</h3>
                  <p className="text-slate-500 text-[13px]">
                    Belum ada sesi les yang berlalu atau cocok dengan pencarianmu.
                  </p>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {loading ? (
              <div className="flex flex-col justify-center items-center py-12">
                <CenterLoader size="md" />
              </div>
            ) : filteredSchedules.length > 0 ? (
              filteredSchedules.map((schedule) => {
                const date = new Date(schedule.schedule_time);
                const att = attendances[schedule.id];
                const isAttended = !!att && att.status !== "absen" && att.status !== "izin";
                const stats = sessionStats[schedule.id] || {
                  myStars: 0,
                  myRank: null,
                  totalRanked: 0,
                  topThree: [],
                };
                const acts = activitiesBySchedule[schedule.id] || [];

                return (
                  <Card
                    key={schedule.id}
                    className="p-0 flex flex-col sm:flex-row items-stretch cursor-pointer transition-all overflow-hidden group border-2 border-slate-200 hover:border-indigo-400 hover:shadow-lg"
                    onClick={() => handleOpenSchedule(schedule, "materi")}
                  >
                    <div className="w-full sm:w-28 p-6 flex flex-row sm:flex-col items-center justify-center shrink-0 gap-3 border-b sm:border-b-0 sm:border-r border-slate-100 bg-slate-50 text-slate-500">
                      <span className="text-sm uppercase font-bold">
                        {date.toLocaleDateString("id-ID", { month: "short" })}
                      </span>
                      <span className="text-3xl sm:text-4xl leading-none font-black">
                        {date.getDate()}
                      </span>
                    </div>

                    <div className="flex-1 p-6 flex flex-col justify-center">
                      <h3 className="text-xl text-slate-800 transition-colors font-black group-hover:text-indigo-700">
                        {schedule.title}
                      </h3>
                      {schedule.topic && (() => {
                        const topics = parseTopics(schedule.topic);
                        return (
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {topics.map((t, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 font-bold text-xs"
                              >
                                {topics.length > 1 ? `${i + 1}. ${t}` : `Topik: ${t}`}
                              </span>
                            ))}
                            {schedule.subtopic && (
                              <span className="text-slate-500 font-medium text-xs">
                                — {schedule.subtopic}
                              </span>
                            )}
                          </div>
                        );
                      })()}

                      <div className="flex flex-wrap items-center gap-2 mt-4">
                        <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
                          <Clock className="w-3.5 h-3.5" />
                          {date.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}{" "}
                          WIB
                        </span>
                        <span className="flex items-center gap-1.5 text-xs font-black text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                          <Star className="w-3.5 h-3.5 fill-amber-400" /> {stats.myStars} Bintang
                        </span>
                        {stats.myRank !== null && (
                          <span className="flex items-center gap-1.5 text-xs font-black text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-lg border border-indigo-200">
                            <Trophy className="w-3.5 h-3.5" /> Peringkat #{stats.myRank}/
                            {stats.totalRanked}
                          </span>
                        )}
                        <span className="flex items-center gap-1.5 text-xs font-bold text-cyan-800 bg-cyan-50 px-3 py-1.5 rounded-lg border border-cyan-100">
                          <PlayCircle className="w-3.5 h-3.5" /> {acts.length} Aktivitas
                        </span>
                        {isAttended ? (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-lg border border-emerald-100">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Hadir
                          </span>
                        ) : (
                          <span className="flex items-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-1.5 rounded-lg border border-rose-100">
                            <KeyRound className="w-3.5 h-3.5" /> Tidak Hadir
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="hidden sm:flex items-center justify-center p-6 text-slate-300 group-hover:text-indigo-500 transition-colors">
                      <ChevronRight className="w-6 h-6" />
                    </div>
                  </Card>
                );
              })
            ) : (
              <div className="text-center py-16 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200">
                <Archive className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-slate-700 mb-1">Arsip Kosong</h3>
                <p className="text-slate-500">Belum ada sesi les yang berlalu.</p>
              </div>
            )}
          </div>
        )}

        {/* Enriched Tabbed Modal */}
        <Modal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          title="Detail Riwayat Sesi Les"
          size="xl"
        >
          {selectedSchedule &&
            (() => {
              const dateObj = new Date(selectedSchedule.schedule_time);
              const attRecord = attendances[selectedSchedule.id];
              const isAttended =
                !!attRecord && attRecord.status !== "absen" && attRecord.status !== "izin";
              const stats = sessionStats[selectedSchedule.id] || {
                myStars: 0,
                myRank: null,
                totalRanked: 0,
                topThree: [],
              };
              const acts = activitiesBySchedule[selectedSchedule.id] || [];
              const doneActs = acts.filter((a) => submissionsByPackage[a.id]).length;

              return (
                <div className="space-y-5">
                  {/* Top Header & KPI */}
                  <div className="bg-gradient-to-br from-slate-900 to-indigo-950 text-white p-5 rounded-2xl shadow-sm space-y-4">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-2">
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-white/15 text-indigo-100">
                            {selectedSchedule.is_online ? "NIA Tutoring Online (NTO)" : "Tatap Muka"}
                          </span>
                          {isAttended ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-emerald-500/25 text-emerald-200 border border-emerald-400/30">
                              Hadir
                            </span>
                          ) : attRecord?.status === "izin" ? (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-amber-500/25 text-amber-200">
                              Izin
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase bg-rose-500/25 text-rose-200">
                              Tidak Hadir
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl font-black leading-tight">
                          {selectedSchedule.title}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-indigo-200 mt-2">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {dateObj.toLocaleDateString("id-ID", {
                              weekday: "long",
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {dateObj.toLocaleTimeString("id-ID", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            WIB
                          </span>
                          {selectedSchedule.tutor?.full_name && (
                            <span className="flex items-center gap-1">
                              <User className="w-3.5 h-3.5" />
                              {selectedSchedule.tutor.full_name}
                            </span>
                          )}
                          {!selectedSchedule.is_online && selectedSchedule.branch?.name && (
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5" />
                              {selectedSchedule.branch.name}
                            </span>
                          )}
                        </div>
                      </div>

                      <Link
                        href={`/student/jadwal-les/${selectedSchedule.id}`}
                        className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white border border-white/15 transition-colors self-start"
                      >
                        Buka Halaman Sesi <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>

                    {/* 3 KPI Strip */}
                    <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-white/10">
                      <div className="bg-white/10 rounded-xl p-3">
                        <p className="text-[10px] font-bold uppercase text-indigo-200">
                          Bintang Diperoleh
                        </p>
                        <p className="text-lg font-black text-amber-300 flex items-center gap-1 mt-0.5">
                          <Star className="w-4 h-4 fill-amber-300" /> {stats.myStars}
                        </p>
                      </div>
                      <div className="bg-white/10 rounded-xl p-3">
                        <p className="text-[10px] font-bold uppercase text-indigo-200">
                          Peringkat di Sesi
                        </p>
                        <p className="text-lg font-black text-white flex items-center gap-1 mt-0.5">
                          <Trophy className="w-4 h-4 text-yellow-300" />
                          {stats.myRank !== null
                            ? `#${stats.myRank} / ${stats.totalRanked}`
                            : "Belum Ada"}
                        </p>
                      </div>
                      <div className="bg-white/10 rounded-xl p-3">
                        <p className="text-[10px] font-bold uppercase text-indigo-200">
                          Aktivitas Sesi
                        </p>
                        <p className="text-lg font-black text-cyan-200 flex items-center gap-1 mt-0.5">
                          <PlayCircle className="w-4 h-4" /> {doneActs}/{acts.length} Selesai
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="flex bg-slate-100 p-1 rounded-2xl gap-1">
                    <button
                      type="button"
                      onClick={() => setActiveTab("materi")}
                      className={cn(
                        "flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5",
                        activeTab === "materi"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <BookOpen className="w-4 h-4" /> Materi
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("aktivitas")}
                      className={cn(
                        "flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5",
                        activeTab === "aktivitas"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <PlayCircle className="w-4 h-4" /> Aktivitas ({acts.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab("peringkat")}
                      className={cn(
                        "flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-black transition-all flex items-center justify-center gap-1.5",
                        activeTab === "peringkat"
                          ? "bg-white text-slate-900 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      )}
                    >
                      <Trophy className="w-4 h-4" /> Bintang &amp; Peringkat
                    </button>
                  </div>

                  {/* TAB 1: MATERI */}
                  {activeTab === "materi" && (
                    <div className="space-y-4">
                      {selectedSchedule.topic ? (() => {
                        const topics = parseTopics(selectedSchedule.topic);
                        return (
                        <div className="bg-indigo-50/70 p-4 rounded-2xl border border-indigo-100 space-y-2.5">
                          <div>
                            <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                              {topics.length > 1
                                ? `Topik Materi (${topics.length} Topik)`
                                : "Topik Materi"}
                            </span>
                            {topics.length > 1 ? (
                              <div className="flex flex-wrap gap-2 mt-1.5">
                                {topics.map((t, i) => (
                                  <span
                                    key={i}
                                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white border border-indigo-200 text-slate-800 text-sm font-black shadow-xs"
                                  >
                                    <span className="w-5 h-5 rounded-md bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center">
                                      {i + 1}
                                    </span>
                                    {t}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="font-black text-slate-800 text-base">
                                {topics[0] || selectedSchedule.topic}
                              </p>
                            )}
                          </div>
                          {selectedSchedule.subtopic && (
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 block mb-1.5">
                                Subtopik
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {String(selectedSchedule.subtopic)
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter(Boolean)
                                  .map((sub, idx) => (
                                    <span
                                      key={idx}
                                      className="px-2.5 py-1 rounded-full bg-white border border-indigo-200 text-indigo-700 text-xs font-bold"
                                    >
                                      {sub}
                                    </span>
                                  ))}
                              </div>
                            </div>
                          )}
                          {selectedSchedule.learning_objectives && (
                            <div className="pt-2 border-t border-indigo-200/60">
                              <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
                                <Target className="w-3.5 h-3.5 text-indigo-500" /> Tujuan Pembelajaran
                              </span>
                              <p className="text-sm text-slate-700 font-medium whitespace-pre-wrap">
                                {selectedSchedule.learning_objectives}
                              </p>
                            </div>
                          )}
                        </div>
                        );
                      })() : (
                        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-sm text-slate-500 font-medium">
                          {selectedSchedule.description ||
                            "Belum ada catatan topik khusus untuk sesi ini."}
                        </div>
                      )}

                      {(selectedSchedule.summary || selectedSchedule.description) && (
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                            <FileText className="w-4 h-4" /> Ringkasan Pertemuan
                          </h4>
                          <div className="bg-white p-4 rounded-2xl text-slate-700 text-sm leading-relaxed whitespace-pre-wrap border border-slate-200 font-medium">
                            {selectedSchedule.summary || selectedSchedule.description}
                          </div>
                        </div>
                      )}

                      {selectedSchedule.shared_notes && (
                        <div>
                          <h4 className="text-xs font-black uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                            <StickyNote className="w-4 h-4 text-amber-500" /> Catatan Papan Bersama
                          </h4>
                          <div className="bg-amber-50/50 p-4 rounded-2xl text-slate-700 text-sm leading-relaxed whitespace-pre-wrap border border-amber-200/70 font-medium">
                            {selectedSchedule.shared_notes}
                          </div>
                        </div>
                      )}

                      {(selectedSchedule.drive_link || selectedSchedule.material_link) && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {selectedSchedule.drive_link && (
                            <a
                              href={selectedSchedule.drive_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition-colors group"
                            >
                              <div className="w-10 h-10 bg-teal-50 text-[#108B96] rounded-xl flex items-center justify-center shrink-0">
                                <Link2 className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h5 className="font-bold text-slate-800 text-sm group-hover:text-[#108B96] truncate">
                                  Modul Google Drive
                                </h5>
                                <p className="text-xs text-slate-500">Buka bahan ajar sesi</p>
                              </div>
                            </a>
                          )}
                          {selectedSchedule.material_link && (
                            <a
                              href={selectedSchedule.material_link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-3 p-4 bg-white hover:bg-slate-50 border border-slate-200 rounded-2xl transition-colors group"
                            >
                              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                                <FileText className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <h5 className="font-bold text-slate-800 text-sm group-hover:text-emerald-700 truncate">
                                  Tautan Materi Tambahan
                                </h5>
                                <p className="text-xs text-slate-500">Lihat referensi pembelajaran</p>
                              </div>
                            </a>
                          )}
                        </div>
                      )}

                      {/* Rating Sesi */}
                      {isAttended && (
                        <div className="bg-amber-50/80 border border-amber-200 p-5 rounded-2xl flex flex-col sm:flex-row gap-4 items-center justify-between">
                          <div>
                            <h4 className="font-black text-amber-900 text-base">
                              Penilaian Sesi Ini
                            </h4>
                            <p className="text-xs text-amber-800/80 font-semibold mt-0.5">
                              {attRecord.rating
                                ? `Anda memberi rating ${attRecord.rating}/5 bintang.`
                                : "Bagaimana pengalamanmu belajar di sesi ini?"}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {[1, 2, 3, 4, 5].map((star) => {
                              const currentRating = attRecord.rating || 0;
                              const isFilled = star <= (ratingHover || currentRating);
                              return (
                                <button
                                  key={star}
                                  type="button"
                                  disabled={!!attRecord.rating}
                                  className={cn(
                                    "p-1 transition-transform",
                                    !attRecord.rating ? "hover:scale-110" : "cursor-default"
                                  )}
                                  onMouseEnter={() => !attRecord.rating && setRatingHover(star)}
                                  onMouseLeave={() => !attRecord.rating && setRatingHover(0)}
                                  onClick={() => handleRate(star)}
                                >
                                  <Star
                                    className={cn(
                                      "w-8 h-8",
                                      isFilled
                                        ? "fill-yellow-400 text-yellow-400"
                                        : "fill-transparent text-slate-300"
                                    )}
                                  />
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: AKTIVITAS SESI */}
                  {activeTab === "aktivitas" && (
                    <div className="space-y-3">
                      {acts.length === 0 ? (
                        <div className="text-center py-12 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                          <PlayCircle className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                          <p className="text-sm font-bold text-slate-600">
                            Tidak ada aktivitas / kuis pada sesi ini.
                          </p>
                        </div>
                      ) : (
                        acts.map((act: any, idx: number) => {
                          const sub = submissionsByPackage[act.id];
                          const isExternal =
                            act.activity_type === "pdf" || act.activity_type === "link";
                          const externalUrl = act.link_url || act.file_url;

                          return (
                            <div
                              key={act.id}
                              className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-indigo-200 transition-colors"
                            >
                              <div className="flex items-start gap-3.5 min-w-0">
                                <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                                  {act.activity_type === "pdf" ? (
                                    <FileText className="w-5 h-5" />
                                  ) : act.activity_type === "link" ? (
                                    <Link2 className="w-5 h-5" />
                                  ) : (
                                    <Sparkles className="w-5 h-5" />
                                  )}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2 mb-1">
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                                      Aktivitas {idx + 1} •{" "}
                                      {act.activity_type === "pdf"
                                        ? "Modul PDF"
                                        : act.activity_type === "link"
                                        ? "Tautan"
                                        : "Kuis / Latihan CBT"}
                                    </span>
                                    {sub ? (
                                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-emerald-100 text-emerald-700">
                                        Selesai • Skor {sub.score ?? 0} • +{sub.stars_earned ?? 0}{" "}
                                        Bintang
                                      </span>
                                    ) : (
                                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-700">
                                        Belum Dikerjakan
                                      </span>
                                    )}
                                  </div>
                                  <h4 className="font-black text-slate-800 text-sm sm:text-base truncate">
                                    {act.title}
                                  </h4>
                                </div>
                              </div>

                              {isExternal ? (
                                externalUrl ? (
                                  <a
                                    href={externalUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
                                  >
                                    Buka Materi <ExternalLink className="w-3.5 h-3.5" />
                                  </a>
                                ) : null
                              ) : (
                                <Link
                                  href={`/student/jadwal-les/${selectedSchedule.id}/cbt/${act.id}`}
                                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                                >
                                  {sub ? "Lihat Hasil / Pembahasan" : "Kerjakan Aktivitas"}
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </Link>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}

                  {/* TAB 3: BINTANG & PERINGKAT */}
                  {activeTab === "peringkat" && profile?.id && (
                    <div className="space-y-4">
                      <div className="bg-gradient-to-r from-amber-50 to-indigo-50 border border-amber-200/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="w-11 h-11 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center shrink-0 shadow-sm">
                            <Award className="w-6 h-6" />
                          </div>
                          <div>
                            <p className="text-xs font-black uppercase tracking-wider text-slate-500">
                              Capaian Kamu di Sesi Ini
                            </p>
                            <p className="text-base font-black text-slate-900">
                              {stats.myRank !== null
                                ? `Peringkat #${stats.myRank} dari ${stats.totalRanked} siswa`
                                : "Belum masuk peringkat bintang sesi ini"}
                            </p>
                          </div>
                        </div>
                        <div className="inline-flex items-center gap-2 bg-white px-4 py-2 rounded-xl border border-amber-200 font-black text-amber-700 shadow-xs">
                          <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
                          {stats.myStars} Bintang Diperoleh
                        </div>
                      </div>

                      <SessionLeaderboard
                        scheduleId={selectedSchedule.id}
                        studentId={profile.id}
                      />
                    </div>
                  )}
                </div>
              );
            })()}
        </Modal>
      </div>
    </div>
  );
}
