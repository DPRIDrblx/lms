"use client";

import { useEffect, useState, use, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  Hand,
  MessageSquare,
  MonitorPlay,
  X,
  MicOff,
  Mic,
  Sparkles,
  HelpCircle,
  Star,
  LogOut,
  Send,
  Lightbulb,
  AlertCircle,
  Maximize2,
  Minimize2,
  ExternalLink,
  CheckCircle2,
  Clock,
  ShieldCheck,
} from "lucide-react";
import {
  LiveKitRoom,
  useTracks,
  VideoTrack,
  RoomAudioRenderer,
  useLocalParticipant,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";
import { CenterLoader } from "@/components/ui/center-loader";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Draggable from "react-draggable";
import { SessionRatingModal } from "@/components/online/SessionRatingModal";
import { NtoLofiPlayer } from "@/components/online/NtoLofiPlayer";
import { InRoomActivityModal } from "@/components/online/InRoomActivityModal";
import {
  CanvaPresentationStage,
  PresentationState,
  LaserPoint,
} from "@/components/online/CanvaPresentationStage";
import {
  showTutorAnnouncementSwal,
  showActivityAlertSwal,
  showStageStatusSwal,
  showSessionStatusSwal,
  showPollAlertSwal,
  showPresentationAlertSwal,
} from "@/lib/nto-swal";

type SessionState = "live" | "paused" | "ended";
type StudentPanelTab = "chat" | "activities" | "qa" | null;

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isHost?: boolean;
}

function StudentOnlineClassStageInner({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user, profile } = useAuth();
  const supabase = createClient();

  const [schedule, setSchedule] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sessionState, setSessionState] = useState<SessionState>("live");
  const [rulesEndsAt, setRulesEndsAt] = useState<number>(0);
  const [rulesSecondsLeft, setRulesSecondsLeft] = useState<number>(0);
  const [hasTutorVideo, setHasTutorVideo] = useState<boolean>(false);
  const [showRatingModal, setShowRatingModal] = useState(false);

  // Canva Presentation & In-Room Activity Modal State
  const [presentation, setPresentation] = useState<PresentationState>({
    active: false,
    mode: "canva_embed",
    title: "",
    page: 1,
    totalPages: 1,
    zoom: 1,
    lockStudentView: true,
  });
  const [laserPoint, setLaserPoint] = useState<LaserPoint | null>(null);
  const [activeActivityPkg, setActiveActivityPkg] = useState<any | null>(null);

  // Stage & Control State
  const [isHandRaised, setIsHandRaised] = useState(false);
  const [isOnStage, setIsOnStage] = useState(false);
  const [activePanel, setActivePanel] = useState<StudentPanelTab>(null);
  const [unreadChat, setUnreadChat] = useState(0);
  const [hasNewActivity, setHasNewActivity] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // LiveKit Local Participant (for when student is invited on stage)
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();

  // Realtime Data State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [activePoll, setActivePoll] = useState<any>(null);
  const [selectedPollOption, setSelectedPollOption] = useState<number | null>(null);
  const [cbtPackages, setCbtPackages] = useState<any[]>([]);
  const [qaList, setQaList] = useState<any[]>([]);
  const [qaQuestion, setQaQuestion] = useState("");
  const [qaAnonymous, setQaAnonymous] = useState(false);
  const [isSendingQa, setIsSendingQa] = useState(false);
  const [mood, setMood] = useState<string | null>(null);

  const channelRef = useRef<any>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const activePanelRef = useRef<StudentPanelTab>(activePanel);
  const hasShownEndedRef = useRef(false);
  const sessionStateRef = useRef<SessionState>(sessionState);
  const cbtPackagesRef = useRef<any[]>([]);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  useEffect(() => {
    cbtPackagesRef.current = cbtPackages;
  }, [cbtPackages]);

  useEffect(() => {
    activePanelRef.current = activePanel;
    if (activePanel === "chat") setUnreadChat(0);
    if (activePanel === "activities") setHasNewActivity(false);
  }, [activePanel]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activePanel]);

  useEffect(() => {
    if (!rulesEndsAt) {
      setRulesSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((rulesEndsAt - Date.now()) / 1000));
      setRulesSecondsLeft(remaining);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 250);
    return () => clearInterval(timer);
  }, [rulesEndsAt]);

  // Restore saved chat
  useEffect(() => {
    if (resolvedParams.id) {
      const saved = localStorage.getItem(`chat_${resolvedParams.id}`);
      if (saved) {
        try {
          setMessages(JSON.parse(saved));
        } catch {
          // ignore
        }
      }
    }
  }, [resolvedParams.id]);

  useEffect(() => {
    if (resolvedParams.id && messages.length > 0) {
      localStorage.setItem(`chat_${resolvedParams.id}`, JSON.stringify(messages));
    }
  }, [messages, resolvedParams.id]);

  const studentName =
    profile?.full_name || (user as any)?.user_metadata?.full_name || "Siswa";

  const triggerEndedState = useCallback(async () => {
    setSessionState("ended");
    setPresentation((prev) => ({ ...prev, active: false }));
    setLaserPoint(null);
    setIsOnStage(false);
    setIsHandRaised(false);
    try {
      await localParticipant.setMicrophoneEnabled(false);
    } catch {
      // ignore if mic not active
    }
    if (!hasShownEndedRef.current) {
      hasShownEndedRef.current = true;
      setShowRatingModal(true);
    }
  }, [localParticipant]);

  const openActivityById = useCallback(
    async (pkgId: string) => {
      if (!pkgId) return;
      const existing = cbtPackagesRef.current.find((p) => p.id === pkgId);
      if (existing) {
        setActiveActivityPkg(existing);
        return;
      }
      const { data } = await supabase
        .from("session_cbt_packages")
        .select("*")
        .eq("id", pkgId)
        .maybeSingle();
      if (data) {
        setActiveActivityPkg(data);
      }
    },
    [supabase]
  );

  const fetchActivitiesAndQa = useCallback(async () => {
    if (!resolvedParams.id) return;
    const [{ data: pkgs }, { data: qas }] = await Promise.all([
      supabase
        .from("session_cbt_packages")
        .select("*")
        .eq("schedule_id", resolvedParams.id)
        .in("status", ["active", "ended"])
        .order("created_at", { ascending: false }),
      supabase
        .from("class_qa_board")
        .select("*, profiles(full_name)")
        .eq("schedule_id", resolvedParams.id)
        .order("created_at", { ascending: false }),
    ]);
    if (pkgs) setCbtPackages(pkgs);
    if (qas) setQaList(qas);
  }, [resolvedParams.id, supabase]);

  useEffect(() => {
    const fetchScheduleAndAttend = async () => {
      const { data: schedData } = await supabase
        .from("center_schedules")
        .select("*, tutor:tutor_id(full_name, avatar_url)")
        .eq("id", resolvedParams.id)
        .single();

      if (schedData) {
        setSchedule(schedData);
        if (schedData.online_session_state === "paused") {
          setSessionState("paused");
        } else if (schedData.online_session_state === "ended") {
          triggerEndedState();
        }
      }

      // Auto-record attendance
      if (user && schedData?.is_online) {
        await supabase
          .from("center_schedule_attendances")
          .upsert(
            {
              schedule_id: resolvedParams.id,
              student_id: user.id,
              status: "hadir",
            },
            { onConflict: "schedule_id,student_id" }
          );
      }

      await fetchActivitiesAndQa();
      setLoading(false);
    };
    fetchScheduleAndAttend();

    const interval = setInterval(fetchActivitiesAndQa, 6000);
    return () => clearInterval(interval);
  }, [resolvedParams.id, user, supabase, fetchActivitiesAndQa, triggerEndedState]);

  // Setup Realtime Channel
  useEffect(() => {
    if (!resolvedParams.id || !user) return;

    const channel = supabase.channel(`room_${resolvedParams.id}`, {
      config: { presence: { key: user.id } },
    });

    channel
      .on("broadcast", { event: "chat" }, ({ payload }: { payload: ChatMessage }) => {
        setMessages((prev) => {
          if (prev.some((m) => m.id === payload.id)) return prev;
          return [...prev, payload];
        });
        if (activePanelRef.current !== "chat") {
          setUnreadChat((c) => c + 1);
        }
      })
      .on(
        "broadcast",
        { event: "session_state" },
        ({ payload }: { payload: { state: SessionState; rulesEndsAt?: number } }) => {
          const prevState = sessionStateRef.current;
          if (payload.state === "ended") {
            setRulesEndsAt(0);
            triggerEndedState();
            showSessionStatusSwal({ state: "ended" });
          } else if (payload.state === "paused") {
            setRulesEndsAt(0);
            setLaserPoint(null);
            setSessionState("paused");
            if (prevState !== "paused") {
              showSessionStatusSwal({ state: "paused" });
            }
          } else {
            setSessionState("live");
            if (typeof payload.rulesEndsAt === "number") {
              setRulesEndsAt(payload.rulesEndsAt);
            }
            if (prevState === "paused") {
              showSessionStatusSwal({ state: "resumed" });
            }
          }
        }
      )
      .on(
        "broadcast",
        { event: "tutor_announcement" },
        ({ payload }: { payload: { title: string; message: string; sender?: string } }) => {
          showTutorAnnouncementSwal(payload);
        }
      )
      .on("broadcast", { event: "poll" }, ({ payload }: { payload: any }) => {
        setActivePoll(payload);
        setSelectedPollOption(null);
        setHasNewActivity(true);
        showPollAlertSwal({
          question: payload.question,
          onAnswerNow: () => setActivePanel("activities"),
        });
      })
      .on("broadcast", { event: "activity_alert" }, ({ payload }: { payload: any }) => {
        fetchActivitiesAndQa();
        setHasNewActivity(true);
        showActivityAlertSwal({
          title: payload.title,
          onOpenNow: () => openActivityById(payload.id),
        });
      })
      .on("broadcast", { event: "accept_hand_raise" }, ({ payload }: { payload: any }) => {
        if (payload.id === user.id) {
          setIsOnStage(true);
          setIsHandRaised(false);
          showStageStatusSwal({ accepted: true });
        }
      })
      .on("broadcast", { event: "remove_from_stage" }, async ({ payload }: { payload: any }) => {
        if (payload.id === user.id) {
          try {
            await localParticipant.setMicrophoneEnabled(false);
          } catch {
            // ignore
          }
          setIsOnStage(false);
          showStageStatusSwal({ accepted: false });
        }
      })
      .on(
        "broadcast",
        { event: "presentation_state" },
        ({ payload }: { payload: { presentation: PresentationState; notify?: boolean } }) => {
          if (payload?.presentation) {
            setPresentation(payload.presentation);
            if (!payload.presentation.active) {
              setLaserPoint(null);
            } else if (payload.notify) {
              showPresentationAlertSwal({ title: payload.presentation.title });
            }
          }
        }
      )
      .on(
        "broadcast",
        { event: "presentation_laser" },
        ({ payload }: { payload: LaserPoint }) => {
          setLaserPoint(payload);
        }
      )
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        Object.values(state).forEach((presences: any) => {
          presences.forEach((p: any) => {
            if (p.role === "tutor") {
              if (p.sessionState === "ended") {
                setRulesEndsAt(0);
                triggerEndedState();
              } else if (p.sessionState === "paused") {
                setRulesEndsAt(0);
                setSessionState("paused");
              } else if (p.sessionState === "live") {
                setSessionState("live");
                if (typeof p.rulesEndsAt === "number") {
                  setRulesEndsAt(p.rulesEndsAt);
                }
              }
              if (p.presentation) {
                setPresentation(p.presentation);
              }
            }
          });
        });
      })
      .subscribe(async (status: any) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: user.id,
            name: studentName,
            role: "student",
          });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [
    resolvedParams.id,
    user,
    supabase,
    studentName,
    fetchActivitiesAndQa,
    triggerEndedState,
    openActivityById,
    localParticipant,
  ]);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: studentName,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
      isHost: false,
    };
    setMessages((prev) => [...prev, msg]);
    channelRef.current?.send({ type: "broadcast", event: "chat", payload: msg });
    setChatInput("");
  };

  const toggleHandRaise = () => {
    if (sessionState !== "live") {
      toast.error("Tunggu sesi berlangsung untuk meminta naik ke panggung.");
      return;
    }
    const next = !isHandRaised;
    setIsHandRaised(next);
    if (next) {
      channelRef.current?.send({
        type: "broadcast",
        event: "raise_hand",
        payload: { id: user?.id, studentName },
      });
      toast.success("Permintaan naik panggung dikirim ke Tutor ✋");
    } else {
      channelRef.current?.send({
        type: "broadcast",
        event: "cancel_hand_raise",
        payload: { id: user?.id },
      });
    }
  };

  const handleLeaveStage = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(false);
    } catch {
      // ignore
    }
    setIsOnStage(false);
    channelRef.current?.send({
      type: "broadcast",
      event: "student_leave_stage",
      payload: { id: user?.id },
    });
  };

  const handleMood = async (m: string) => {
    if (!user) return;
    setMood(m);
    await supabase.from("class_mood_meter").insert({
      schedule_id: resolvedParams.id,
      student_id: user.id,
      mood: m,
    });
    toast.success(
      `Reaksi terkirim: ${
        m === "paham" ? "💡 Paham" : m === "bingung" ? "🤔 Bingung" : "🐢 Terlalu Cepat"
      }`
    );
  };

  const handleAskTutor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaQuestion.trim() || !user) return;
    setIsSendingQa(true);
    const { error } = await supabase.from("class_qa_board").insert({
      schedule_id: resolvedParams.id,
      student_id: qaAnonymous ? null : user.id,
      question: qaQuestion.trim(),
    });
    setIsSendingQa(false);

    if (error) {
      toast.error(error.message || "Gagal mengirim pertanyaan");
    } else {
      toast.success("Pertanyaan terkirim ke Tutor!");
      setQaQuestion("");
      channelRef.current?.send({ type: "broadcast", event: "new_qa", payload: {} });
      fetchActivitiesAndQa();
    }
  };

  const toggleFullscreen = async () => {
    if (!stageContainerRef.current) return;
    if (!document.fullscreenElement) {
      await stageContainerRef.current.requestFullscreen?.();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen?.();
      setIsFullscreen(false);
    }
  };

  const togglePanel = (tab: StudentPanelTab) => {
    setActivePanel((prev) => (prev === tab ? null : tab));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#121418] text-white flex flex-col items-center justify-center">
        <CenterLoader size="lg" />
        <p className="text-slate-400 mt-4 animate-pulse font-medium">
          Memasuki ruangan NIA Tutoring Online...
        </p>
      </div>
    );
  }

  if (!schedule) return null;

  const activeActivityCount =
    cbtPackages.filter((p) => p.status === "active").length + (activePoll ? 1 : 0);

  const shouldPlayLofi =
    sessionState === "ended" ||
    sessionState === "paused" ||
    rulesSecondsLeft > 0 ||
    (!hasTutorVideo && !presentation.active);

  const lofiLabel =
    sessionState === "ended"
      ? "Kelas Selesai"
      : sessionState === "paused"
      ? "Kelas Dijeda"
      : rulesSecondsLeft > 0
      ? "Peraturan Kelas"
      : "Tunggu Sebentar";

  return (
    <div
      ref={stageContainerRef}
      className="fixed inset-0 z-[100] bg-[#121418] text-white flex flex-col overflow-hidden font-sans select-none"
    >
      {/* Keep audio flowing during live & paused states */}
      {sessionState !== "ended" && <RoomAudioRenderer />}

      {/* Top Zoom-Style Header */}
      <header className="h-14 border-b border-white/10 bg-[#1B1D22]/95 backdrop-blur-md flex items-center justify-between px-3 sm:px-5 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
            title="Kembali"
          >
            <ChevronLeft className="w-5 h-5 text-slate-200" />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-sm sm:text-base text-white truncate">
                {schedule.title}
              </h1>
              {sessionState === "live" && (
                <span className="shrink-0 bg-red-600 text-white text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  LIVE
                </span>
              )}
              {sessionState === "paused" && (
                <span className="shrink-0 bg-amber-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider">
                  DIJEDA
                </span>
              )}
              {sessionState === "ended" && (
                <span className="shrink-0 bg-emerald-500 text-slate-950 text-[10px] font-black uppercase px-2 py-0.5 rounded-full tracking-wider">
                  SELESAI
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-medium truncate">
              Tutor: {schedule.tutor?.full_name || "Tutor NIA"} • NIA Tutoring Online
              {schedule.topic ? ` • Topik: ${schedule.topic}` : ""}
            </p>
          </div>
        </div>

        <button
          onClick={toggleFullscreen}
          className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
          title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4 text-slate-200" />
          ) : (
            <Maximize2 className="w-4 h-4 text-slate-200" />
          )}
        </button>
      </header>

      {/* Main Content Area: Dominant Center Stage + Toggleable Right Panel */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Dominant Center Stage */}
        <main className="flex-1 min-w-0 relative bg-black flex items-center justify-center p-2 sm:p-4 overflow-hidden">
          <NtoLofiPlayer shouldPlay={shouldPlayLofi} label={lofiLabel} />

          <div className="w-full h-full relative bg-[#0B0D11] rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center">
            {sessionState === "ended" ? (
              <>
                <img
                  src="/tampilan-nto/kelas-selesai.gif"
                  alt="Kelas Selesai"
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl shadow-2xl flex flex-wrap items-center justify-center gap-3">
                  <span className="text-xs sm:text-sm font-bold text-emerald-400">
                    Sesi kelas telah selesai!
                  </span>
                  <Button
                    size="sm"
                    onClick={() => setShowRatingModal(true)}
                    className="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black rounded-xl text-xs h-8"
                  >
                    <Star className="w-3.5 h-3.5 mr-1.5 fill-slate-950" /> Beri Nilai Kelas
                  </Button>
                </div>
              </>
            ) : sessionState === "paused" ? (
              <>
                <img
                  src="/tampilan-nto/kelas-dijeda.gif"
                  alt="Kelas Dijeda"
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-amber-500/30 px-4 py-2 rounded-2xl shadow-xl">
                  <span className="text-xs sm:text-sm font-bold text-amber-300">
                    Tutor sedang menjeda sesi sebentar...
                  </span>
                </div>
              </>
            ) : rulesSecondsLeft > 0 ? (
              <>
                <img
                  src="/tampilan-nto/peraturan.webp"
                  alt="Peraturan Kelas NIA Tutoring Online"
                  className="w-full h-full object-contain"
                />
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-indigo-400/30 px-4 py-2 rounded-2xl shadow-2xl flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span className="text-xs sm:text-sm font-bold text-white">
                    Peraturan Kelas • Kelas dimulai dalam{" "}
                    <span className="text-indigo-300 font-black tabular-nums">
                      00:{String(rulesSecondsLeft).padStart(2, "0")}
                    </span>
                  </span>
                </div>
              </>
            ) : presentation.active ? (
              <>
                <CanvaPresentationStage
                  presentation={presentation}
                  isTutor={false}
                  laserPoint={laserPoint}
                />
                <TutorCameraPip schedule={schedule} />
              </>
            ) : (
              <TutorStreamRenderer
                schedule={schedule}
                onMediaAvailabilityChange={setHasTutorVideo}
              />
            )}

            {/* Floating On-Stage / Waiting Badge */}
            {sessionState === "live" && isHandRaised && !isOnStage && (
              <div className="absolute top-3 right-3 bg-amber-500/95 text-slate-950 px-3 py-1.5 rounded-xl text-xs font-black shadow-lg flex items-center gap-1.5 z-20">
                <Hand className="w-3.5 h-3.5 animate-bounce" />
                Menunggu izin naik panggung...
              </div>
            )}
            {sessionState === "live" && isOnStage && (
              <div className="absolute top-3 right-3 bg-emerald-500/95 text-slate-950 px-3 py-1.5 rounded-xl text-xs font-black shadow-lg flex items-center gap-1.5 z-20">
                {isMicrophoneEnabled ? (
                  <Mic className="w-3.5 h-3.5" />
                ) : (
                  <MicOff className="w-3.5 h-3.5 text-red-700" />
                )}
                Anda di Panggung
              </div>
            )}
          </div>
        </main>

        {/* Toggleable Zoom-Style Side Panel */}
        {activePanel && (
          <aside className="fixed sm:static inset-y-14 right-0 w-full sm:w-88 md:w-96 bg-[#1B1D22] border-l border-white/10 flex flex-col shrink-0 z-30 shadow-2xl animate-in slide-in-from-right-4 duration-200">
            <div className="h-12 px-4 border-b border-white/10 flex items-center justify-between bg-[#22252C]">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                {activePanel === "chat" && (
                  <>
                    <MessageSquare className="w-4 h-4 text-blue-400" /> Live Chat
                  </>
                )}
                {activePanel === "activities" && (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400" /> Aktivitas Kelas
                  </>
                )}
                {activePanel === "qa" && (
                  <>
                    <HelpCircle className="w-4 h-4 text-indigo-400" /> Tanya Tutor
                  </>
                )}
              </h3>
              <button
                onClick={() => setActivePanel(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* LIVE CHAT PANEL */}
            {activePanel === "chat" && (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3 select-text">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-10">
                      <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                      <p className="text-sm font-medium">
                        Belum ada pesan di ruang diskusi.
                      </p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "max-w-[88%] p-3 rounded-2xl text-sm",
                          msg.isHost
                            ? "bg-indigo-600/40 border border-indigo-400/30 text-white mr-auto rounded-bl-sm"
                            : "bg-blue-600 text-white ml-auto rounded-br-sm"
                        )}
                      >
                        <div className="flex justify-between items-center gap-3 mb-1">
                          <span className="font-bold text-[11px] opacity-90">
                            {msg.sender} {msg.isHost && "👑"}
                          </span>
                          <span className="text-[10px] opacity-60">{msg.time}</span>
                        </div>
                        <p className="break-words">{msg.text}</p>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>
                <form
                  onSubmit={handleSendChat}
                  className="p-3 border-t border-white/10 bg-[#22252C] flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Kirim pesan ke kelas..."
                    className="flex-1 bg-[#121418] border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                  />
                  <Button
                    type="submit"
                    size="sm"
                    disabled={!chatInput.trim()}
                    className="bg-blue-600 hover:bg-blue-700 text-white rounded-xl h-9 px-3"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            )}

            {/* AKTIVITAS PANEL */}
            {activePanel === "activities" && (
              <div className="flex-1 p-4 overflow-y-auto space-y-5 select-text">
                {/* Mood Reactions */}
                <div className="bg-[#22252C] border border-white/10 rounded-2xl p-3.5 space-y-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Reaksi Pemahaman
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      onClick={() => handleMood("paham")}
                      className={cn(
                        "py-2 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all",
                        mood === "paham"
                          ? "bg-emerald-500/20 border-emerald-400 text-emerald-300"
                          : "bg-[#121418] border-white/10 text-slate-300 hover:bg-white/5"
                      )}
                    >
                      <Lightbulb className="w-4 h-4" />
                      Paham
                    </button>
                    <button
                      onClick={() => handleMood("bingung")}
                      className={cn(
                        "py-2 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all",
                        mood === "bingung"
                          ? "bg-amber-500/20 border-amber-400 text-amber-300"
                          : "bg-[#121418] border-white/10 text-slate-300 hover:bg-white/5"
                      )}
                    >
                      <HelpCircle className="w-4 h-4" />
                      Bingung
                    </button>
                    <button
                      onClick={() => handleMood("kecepatan")}
                      className={cn(
                        "py-2 px-2 rounded-xl text-xs font-bold flex flex-col items-center gap-1 border transition-all",
                        mood === "kecepatan"
                          ? "bg-blue-500/20 border-blue-400 text-blue-300"
                          : "bg-[#121418] border-white/10 text-slate-300 hover:bg-white/5"
                      )}
                    >
                      <AlertCircle className="w-4 h-4" />
                      Kecepatan
                    </button>
                  </div>
                </div>

                {/* Active Live Poll */}
                {activePoll && (
                  <div className="bg-indigo-950/60 border border-indigo-500/40 rounded-2xl p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                        <MonitorPlay className="w-3.5 h-3.5" /> Polling Langsung
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white">{activePoll.question}</p>
                    <div className="space-y-2">
                      {activePoll.options.map((opt: string, idx: number) => (
                        <button
                          key={idx}
                          disabled={selectedPollOption !== null}
                          onClick={() => {
                            setSelectedPollOption(idx);
                            channelRef.current?.send({
                              type: "broadcast",
                              event: "student_poll_answer",
                              payload: { studentName, optionIndex: idx },
                            });
                            toast.success("Jawaban polling terkirim!");
                          }}
                          className={cn(
                            "w-full text-left px-3 py-2.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2.5",
                            selectedPollOption === idx
                              ? "bg-indigo-600 border-indigo-400 text-white"
                              : "bg-[#121418] border-white/10 text-slate-200 hover:border-indigo-400"
                          )}
                        >
                          <span className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Session CBT / Activity Packages */}
                <div className="space-y-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Aktivitas & Latihan Sesi ({cbtPackages.length})
                  </p>
                  {cbtPackages.length === 0 ? (
                    <div className="p-5 text-center bg-white/5 border border-white/10 rounded-2xl text-xs text-slate-400">
                      Tutor belum mengaktifkan aktivitas yang bisa dikerjakan.
                    </div>
                  ) : (
                    cbtPackages.map((pkg) => {
                      const isCbt =
                        ["cbt", "assignment", "material", "form"].includes(
                          pkg.activity_type
                        ) || !pkg.activity_type;

                      return (
                        <div
                          key={pkg.id}
                          className="p-3.5 rounded-2xl bg-[#22252C] border border-white/10 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="text-sm font-bold text-white leading-snug">
                              {pkg.title}
                            </h4>
                            <span
                              className={cn(
                                "text-[10px] font-black uppercase px-2 py-0.5 rounded-full shrink-0",
                                pkg.status === "active"
                                  ? "bg-red-500/20 text-red-400"
                                  : "bg-white/10 text-slate-400"
                              )}
                            >
                              {pkg.status === "active" ? "Aktif" : "Selesai"}
                            </span>
                          </div>
                          <Button
                            size="sm"
                            onClick={() => setActiveActivityPkg(pkg)}
                            className="w-full h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs"
                          >
                            {isCbt
                              ? pkg.status === "active"
                                ? "Kerjakan di Kelas"
                                : "Lihat Hasil"
                              : "Buka di Kelas"}
                            <ExternalLink className="w-3.5 h-3.5 ml-1.5" />
                          </Button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {/* TANYA TUTOR (Q&A) PANEL */}
            {activePanel === "qa" && (
              <div className="flex-1 flex flex-col overflow-hidden select-text">
                <form
                  onSubmit={handleAskTutor}
                  className="p-4 border-b border-white/10 bg-[#22252C] space-y-3"
                >
                  <textarea
                    value={qaQuestion}
                    onChange={(e) => setQaQuestion(e.target.value)}
                    placeholder="Tulis pertanyaanmu untuk Tutor..."
                    className="w-full p-3 rounded-xl bg-[#121418] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 resize-none min-h-[84px]"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={qaAnonymous}
                        onChange={(e) => setQaAnonymous(e.target.checked)}
                        className="rounded border-white/20 bg-[#121418] text-indigo-500"
                      />
                      Kirim sebagai Anonim
                    </label>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={!qaQuestion.trim() || isSendingQa}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs h-8 px-3"
                    >
                      {isSendingQa ? "Mengirim..." : "Kirim Pertanyaan"}
                    </Button>
                  </div>
                </form>

                <div className="flex-1 p-4 overflow-y-auto space-y-2.5">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">
                    Riwayat Pertanyaan Sesi ({qaList.length})
                  </p>
                  {qaList.length === 0 ? (
                    <div className="py-8 text-center text-xs text-slate-500">
                      Belum ada pertanyaan yang dikirim.
                    </div>
                  ) : (
                    qaList.map((q) => (
                      <div
                        key={q.id}
                        className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-bold text-indigo-300">
                            {q.profiles?.full_name || "Anonim"}
                          </span>
                          <span
                            className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1",
                              q.is_answered
                                ? "bg-emerald-500/20 text-emerald-400"
                                : "bg-amber-500/20 text-amber-300"
                            )}
                          >
                            {q.is_answered ? (
                              <>
                                <CheckCircle2 className="w-3 h-3" /> Terjawab
                              </>
                            ) : (
                              <>
                                <Clock className="w-3 h-3" /> Menunggu
                              </>
                            )}
                          </span>
                        </div>
                        <p className="text-xs text-slate-200 break-words">{q.question}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Zoom-Style Bottom Control Bar */}
      <footer className="h-20 bg-[#1B1D22] border-t border-white/10 px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 z-30">
        <div className="flex items-center gap-1.5 sm:gap-3 overflow-x-auto no-scrollbar py-1 mx-auto sm:mx-0">
          {/* On-stage Mic vs Raise Hand (Minta Naik ke Panggung) */}
          {isOnStage ? (
            <>
              <button
                onClick={async () => {
                  await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
                }}
                className={cn(
                  "flex flex-col items-center justify-center min-w-[64px] sm:min-w-[74px] h-14 px-2 rounded-xl transition-all",
                  isMicrophoneEnabled
                    ? "bg-emerald-500 text-slate-950 font-bold"
                    : "bg-red-500/20 hover:bg-red-500/30 text-red-400"
                )}
              >
                {isMicrophoneEnabled ? (
                  <Mic className="w-5 h-5" />
                ) : (
                  <MicOff className="w-5 h-5" />
                )}
                <span className="text-[10px] font-bold mt-1">
                  {isMicrophoneEnabled ? "Mic On" : "Mute Mic"}
                </span>
              </button>
              <button
                onClick={handleLeaveStage}
                className="flex flex-col items-center justify-center min-w-[76px] sm:min-w-[88px] h-14 px-2 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition-all"
              >
                <Hand className="w-5 h-5" />
                <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
                  Turun Panggung
                </span>
              </button>
            </>
          ) : (
            <button
              onClick={toggleHandRaise}
              disabled={sessionState !== "live"}
              className={cn(
                "flex flex-col items-center justify-center min-w-[82px] sm:min-w-[96px] h-14 px-2.5 rounded-xl transition-all",
                sessionState !== "live" && "opacity-40 cursor-not-allowed",
                isHandRaised
                  ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20"
                  : "bg-white/10 hover:bg-white/15 text-amber-300"
              )}
            >
              <Hand className={cn("w-5 h-5", isHandRaised && "animate-bounce")} />
              <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
                {isHandRaised ? "Batalkan" : "Naik Panggung"}
              </span>
            </button>
          )}

          {/* Live Chat */}
          <button
            onClick={() => togglePanel("chat")}
            className={cn(
              "relative flex flex-col items-center justify-center min-w-[64px] sm:min-w-[74px] h-14 px-2 rounded-xl transition-all",
              activePanel === "chat"
                ? "bg-blue-600 text-white"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <MessageSquare className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1">Live Chat</span>
            {unreadChat > 0 && (
              <span className="absolute top-1.5 right-2 bg-red-500 text-white text-[9px] font-black min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {unreadChat}
              </span>
            )}
          </button>

          {/* Aktivitas */}
          <button
            onClick={() => togglePanel("activities")}
            className={cn(
              "relative flex flex-col items-center justify-center min-w-[64px] sm:min-w-[74px] h-14 px-2 rounded-xl transition-all",
              activePanel === "activities"
                ? "bg-amber-500 text-slate-950"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1">Aktivitas</span>
            {(activeActivityCount > 0 || hasNewActivity) && (
              <span className="absolute top-1.5 right-2 bg-emerald-400 text-slate-950 text-[9px] font-black min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {activeActivityCount || "!"}
              </span>
            )}
          </button>

          {/* Tanya Tutor */}
          <button
            onClick={() => togglePanel("qa")}
            className={cn(
              "flex flex-col items-center justify-center min-w-[70px] sm:min-w-[80px] h-14 px-2 rounded-xl transition-all",
              activePanel === "qa"
                ? "bg-indigo-600 text-white"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <HelpCircle className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">Tanya Tutor</span>
          </button>

          {/* Rating CTA when ended */}
          {sessionState === "ended" && (
            <button
              onClick={() => setShowRatingModal(true)}
              className="flex flex-col items-center justify-center min-w-[72px] sm:min-w-[82px] h-14 px-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 transition-all"
            >
              <Star className="w-5 h-5 fill-slate-950" />
              <span className="text-[10px] font-black mt-1 whitespace-nowrap">
                Beri Rating
              </span>
            </button>
          )}
        </div>

        {/* Exit Room */}
        <Button
          onClick={() => router.back()}
          className="bg-red-600 hover:bg-red-700 text-white font-bold h-11 px-3 sm:px-5 rounded-xl shrink-0 flex items-center gap-2"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Keluar</span>
        </Button>
      </footer>

      {/* Pop-up Live Poll (when active and user hasn't opened panel) */}
      {activePoll && selectedPollOption === null && activePanel !== "activities" && sessionState === "live" && (
        <div className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm z-[250] flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="bg-indigo-600 p-5 relative text-white">
              <button
                onClick={() => setActivePoll(null)}
                className="absolute top-4 right-4 text-white/80 hover:text-white bg-white/15 p-1.5 rounded-full"
              >
                <X className="w-4 h-4" />
              </button>
              <h4 className="font-black text-lg flex items-center gap-2">
                <MonitorPlay className="w-5 h-5" /> Polling Langsung Tutor
              </h4>
            </div>
            <div className="p-6">
              <p className="text-base font-bold text-slate-800 mb-4">{activePoll.question}</p>
              <div className="space-y-2.5">
                {activePoll.options.map((opt: string, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => {
                      setSelectedPollOption(idx);
                      channelRef.current?.send({
                        type: "broadcast",
                        event: "student_poll_answer",
                        payload: { studentName, optionIndex: idx },
                      });
                      toast.success("Jawaban Anda berhasil dikirim ke Tutor!");
                    }}
                    className="w-full text-left p-3.5 rounded-2xl border-2 border-slate-200 hover:border-indigo-400 font-bold text-slate-700 transition-all flex items-center gap-3"
                  >
                    <span className="w-7 h-7 rounded-full bg-slate-100 text-center leading-7 text-xs">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <span>{opt}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* In-Room Activity Modal (keeps teleconference & audio alive) */}
      {user && activeActivityPkg && (
        <InRoomActivityModal
          pkg={activeActivityPkg}
          scheduleId={resolvedParams.id}
          studentId={user.id}
          onClose={() => setActiveActivityPkg(null)}
          onSubmitted={fetchActivitiesAndQa}
        />
      )}

      {/* Rating Pop-up when Tutor ends class */}
      {user && (
        <SessionRatingModal
          isOpen={showRatingModal}
          onClose={() => setShowRatingModal(false)}
          scheduleId={resolvedParams.id}
          scheduleTitle={schedule.title}
          tutorName={schedule.tutor?.full_name}
          studentId={user.id}
          onFinished={() => router.push(`/student/jadwal-les/${resolvedParams.id}`)}
        />
      )}
    </div>
  );
}

function TutorCameraPip({ schedule }: { schedule: any }) {
  const pipRef = useRef<HTMLDivElement>(null);
  const tracks = useTracks([Track.Source.Camera], { onlySubscribed: true });

  const camTrack =
    tracks.find(
      (t) =>
        t.source === Track.Source.Camera &&
        (!schedule?.tutor_id || t.participant.identity === schedule.tutor_id)
    ) || tracks.find((t) => t.source === Track.Source.Camera && !t.participant.isLocal);

  if (!camTrack) return null;

  return (
    <Draggable nodeRef={pipRef} bounds="parent">
      <div
        ref={pipRef}
        className="absolute bottom-4 right-4 w-36 sm:w-48 aspect-video rounded-xl z-20 ring-2 ring-white/30 cursor-move bg-slate-900 overflow-hidden shadow-2xl border border-white/20"
      >
        <VideoTrack
          trackRef={camTrack}
          className="w-full h-full object-cover scale-x-[-1]"
        />
        <div className="absolute bottom-1.5 left-1.5 bg-black/70 backdrop-blur px-2 py-0.5 rounded-md text-white text-[10px] font-bold pointer-events-none">
          {schedule.tutor?.full_name || "Tutor"}
        </div>
      </div>
    </Draggable>
  );
}

function TutorStreamRenderer({
  schedule,
  onMediaAvailabilityChange,
}: {
  schedule: any;
  onMediaAvailabilityChange?: (hasMedia: boolean) => void;
}) {
  const pipRef = useRef<HTMLDivElement>(null);
  const tracks = useTracks([Track.Source.Camera, Track.Source.ScreenShare], {
    onlySubscribed: true,
  });

  // Prioritize Tutor's screen share & camera (fallback to any non-local stream)
  const screenTrack =
    tracks.find(
      (t) =>
        t.source === Track.Source.ScreenShare &&
        (!schedule?.tutor_id || t.participant.identity === schedule.tutor_id)
    ) || tracks.find((t) => t.source === Track.Source.ScreenShare && !t.participant.isLocal);

  const camTrack =
    tracks.find(
      (t) =>
        t.source === Track.Source.Camera &&
        (!schedule?.tutor_id || t.participant.identity === schedule.tutor_id)
    ) || tracks.find((t) => t.source === Track.Source.Camera && !t.participant.isLocal);

  const hasMedia = Boolean(screenTrack || camTrack);

  useEffect(() => {
    onMediaAvailabilityChange?.(hasMedia);
    return () => {
      onMediaAvailabilityChange?.(false);
    };
  }, [hasMedia, onMediaAvailabilityChange]);

  if (screenTrack || camTrack) {
    return (
      <>
        {screenTrack && (
          <div className="w-full h-full relative bg-black">
            <VideoTrack
              trackRef={screenTrack}
              className="w-full h-full object-contain"
            />
            <div className="absolute top-3 left-3 bg-indigo-600/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-white flex items-center gap-2 shadow-sm pointer-events-none">
              <MonitorPlay className="w-4 h-4" />
              <span className="text-xs font-bold">Share Screen Tutor</span>
            </div>
          </div>
        )}
        {camTrack && (
          <Draggable nodeRef={pipRef} bounds="parent" disabled={!screenTrack}>
            <div
              ref={pipRef}
              className={cn(
                "relative bg-slate-900 overflow-hidden shadow-2xl border border-white/20",
                screenTrack
                  ? "absolute bottom-4 right-4 w-36 sm:w-52 aspect-video rounded-xl z-20 ring-2 ring-white/30 cursor-move"
                  : "w-full h-full"
              )}
            >
              <VideoTrack
                trackRef={camTrack}
                className={cn(
                  "w-full h-full",
                  screenTrack ? "object-cover scale-x-[-1]" : "object-contain scale-x-[-1]"
                )}
              />
              <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur px-2.5 py-1 rounded-lg text-white text-xs font-bold pointer-events-none">
                {schedule.tutor?.full_name || "Tutor"}
              </div>
            </div>
          </Draggable>
        )}
      </>
    );
  }

  // Waiting State GIF when tutor has not turned on Camera or Screen Share
  return (
    <img
      src="/tampilan-nto/tunggu-sebentar.gif"
      alt="Tunggu Sebentar"
      className="w-full h-full object-contain"
    />
  );
}

export default function StudentOnlineClassStage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const resolvedParams = use(params);
  const { user, profile } = useAuth();
  const [token, setToken] = useState("");
  const [wsUrl, setWsUrl] = useState("");

  useEffect(() => {
    if (!resolvedParams.id || !user) return;
    fetch("/api/livekit/token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        roomName: `room_${resolvedParams.id}`,
        participantName:
          profile?.full_name || (user as any)?.user_metadata?.full_name || "Siswa",
        participantId: user?.id,
        isTutor: false,
      }),
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.token && d.wsUrl) {
          setToken(d.token);
          setWsUrl(d.wsUrl);
        } else {
          toast.error(d.error || "Gagal mendapatkan token kelas");
        }
      })
      .catch(() => {
        toast.error("Terjadi kesalahan sistem saat menghubungi server");
      });
  }, [resolvedParams.id, user, profile?.full_name]);

  if (!token || !wsUrl) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#121418]">
        <CenterLoader size="lg" />
      </div>
    );
  }

  return (
    <LiveKitRoom token={token} serverUrl={wsUrl} connect={true}>
      <StudentOnlineClassStageInner params={params} />
    </LiveKitRoom>
  );
}
