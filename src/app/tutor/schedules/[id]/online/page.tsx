"use client";

import { useEffect, useState, use, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import {
  ChevronLeft,
  MessageSquare,
  MonitorUp,
  X,
  UserCircle2,
  MicOff,
  Users,
  Video,
  VideoOff,
  Mic,
  Sparkles,
  PauseCircle,
  PlayCircle,
  HelpCircle,
  Hand,
  PhoneOff,
  Maximize2,
  Minimize2,
  CheckCircle2,
  Send,
  Plus,
  ExternalLink,
  Bell,
  ShieldCheck,
  SkipForward,
  Presentation,
  Megaphone,
} from "lucide-react";
import {
  LiveKitRoom,
  useLocalParticipant,
  VideoTrack,
  useTracks,
  RoomAudioRenderer,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";
import { CenterLoader } from "@/components/ui/center-loader";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import Draggable from "react-draggable";
import { NtoLofiPlayer } from "@/components/online/NtoLofiPlayer";
import {
  CanvaPresentationStage,
  CanvaShareModal,
  PresentationState,
  LaserPoint,
} from "@/components/online/CanvaPresentationStage";

const RULES_DURATION_MS = 40_000;

type SessionState = "live" | "paused" | "ended";
type PanelTab = "chat" | "qa" | "activities" | "participants" | null;

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isHost?: boolean;
}

function TutorOnlineClassStageInner({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  const router = useRouter();
  const { user, profile } = useAuth();
  const supabase = createClient();

  const [schedule, setSchedule] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [sessionState, setSessionState] = useState<SessionState>("live");
  const [rulesEndsAt, setRulesEndsAt] = useState<number>(0);
  const [rulesSecondsLeft, setRulesSecondsLeft] = useState<number>(0);

  // Drawer & Modal UI State
  const [activePanel, setActivePanel] = useState<PanelTab>(null);
  const [unreadChat, setUnreadChat] = useState(0);
  const [showEndConfirm, setShowEndConfirm] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Realtime Communication State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [qaList, setQaList] = useState<any[]>([]);
  const [cbtPackages, setCbtPackages] = useState<any[]>([]);
  const [pollForm, setPollForm] = useState({ question: "", options: ["", ""] });
  const [activePollMeta, setActivePollMeta] = useState<{
    question: string;
    options: string[];
  } | null>(null);
  const [pollResults, setPollResults] = useState<{ [key: string]: number }>({});
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [raisedHands, setRaisedHands] = useState<any[]>([]);
  const [onStageStudents, setOnStageStudents] = useState<any[]>([]);

  // Canva / Slide Presentation & Announcement State
  const [presentation, setPresentation] = useState<PresentationState>({
    active: false,
    mode: "canva_embed",
    title: "",
    page: 1,
    totalPages: 1,
    zoom: 1,
    lockStudentView: true,
  });
  const presentationRef = useRef<PresentationState>(presentation);
  const [laserPoint, setLaserPoint] = useState<LaserPoint | null>(null);
  const [showCanvaModal, setShowCanvaModal] = useState(false);
  const [showNotifyModal, setShowNotifyModal] = useState(false);
  const [notifyForm, setNotifyForm] = useState({ title: "", message: "" });

  const channelRef = useRef<any>(null);
  const stageContainerRef = useRef<HTMLDivElement>(null);
  const pipRef = useRef<HTMLDivElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const activePanelRef = useRef<PanelTab>(activePanel);
  const sessionStateRef = useRef<SessionState>(sessionState);
  const rulesEndsAtRef = useRef<number>(rulesEndsAt);

  useEffect(() => {
    activePanelRef.current = activePanel;
    if (activePanel === "chat") setUnreadChat(0);
  }, [activePanel]);

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  useEffect(() => {
    rulesEndsAtRef.current = rulesEndsAt;
    if (!rulesEndsAt) {
      setRulesSecondsLeft(0);
      return;
    }

    const updateTimer = () => {
      const remaining = Math.max(0, Math.ceil((rulesEndsAt - Date.now()) / 1000));
      setRulesSecondsLeft(remaining);
      if (remaining === 0) {
        rulesEndsAtRef.current = 0;
      }
    };

    updateTimer();
    const timer = setInterval(updateTimer, 250);
    return () => clearInterval(timer);
  }, [rulesEndsAt]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activePanel]);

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

  const tutorDisplayName =
    schedule?.tutor?.full_name ||
    profile?.full_name ||
    (user as any)?.user_metadata?.full_name ||
    "Tutor";

  const fetchQaAndActivities = useCallback(async () => {
    if (!resolvedParams.id) return;
    const [{ data: qas }, { data: pkgs }] = await Promise.all([
      supabase
        .from("class_qa_board")
        .select("*, profiles(full_name)")
        .eq("schedule_id", resolvedParams.id)
        .order("created_at", { ascending: false }),
      supabase
        .from("session_cbt_packages")
        .select("*")
        .eq("schedule_id", resolvedParams.id)
        .order("created_at", { ascending: false }),
    ]);
    if (qas) setQaList(qas);
    if (pkgs) setCbtPackages(pkgs);
  }, [resolvedParams.id, supabase]);

  useEffect(() => {
    const fetchSchedule = async () => {
      const { data: schedData } = await supabase
        .from("center_schedules")
        .select("*, tutor:tutor_id(full_name, avatar_url)")
        .eq("id", resolvedParams.id)
        .single();

      if (schedData) {
        setSchedule(schedData);
        const initialState: SessionState =
          schedData.online_session_state === "paused"
            ? "paused"
            : schedData.online_session_state === "ended"
            ? "ended"
            : "live";
        setSessionState(initialState);
        sessionStateRef.current = initialState;

        if (initialState === "live") {
          const storageKey = `nto_rules_ends_${resolvedParams.id}`;
          const saved = sessionStorage.getItem(storageKey);
          let endTs = 0;
          if (saved === null) {
            endTs = Date.now() + RULES_DURATION_MS;
            sessionStorage.setItem(storageKey, String(endTs));
          } else {
            const parsed = Number(saved);
            if (!Number.isNaN(parsed) && parsed > Date.now()) {
              endTs = parsed;
            }
          }
          rulesEndsAtRef.current = endTs;
          setRulesEndsAt(endTs);
        }
      }
      await fetchQaAndActivities();
      setLoading(false);
    };
    fetchSchedule();

    const interval = setInterval(fetchQaAndActivities, 6000);
    return () => clearInterval(interval);
  }, [resolvedParams.id, supabase, fetchQaAndActivities]);

  // Setup Supabase Realtime Channel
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
        if (activePanelRef.current !== "chat" && !payload.isHost) {
          setUnreadChat((c) => c + 1);
        }
      })
      .on("broadcast", { event: "new_qa" }, () => {
        fetchQaAndActivities();
        toast("Ada pertanyaan baru di Tanya Tutor!", { icon: "❓" });
      })
      .on("broadcast", { event: "student_poll_answer" }, ({ payload }: { payload: any }) => {
        setPollResults((prev) => ({
          ...prev,
          [payload.optionIndex]: (prev[payload.optionIndex] || 0) + 1,
        }));
      })
      .on("broadcast", { event: "raise_hand" }, ({ payload }: { payload: any }) => {
        toast(`${payload.studentName} meminta naik ke panggung ✋`, { icon: "✋" });
        setRaisedHands((prev) => {
          if (prev.find((h) => h.id === payload.id)) return prev;
          return [...prev, payload];
        });
      })
      .on("broadcast", { event: "cancel_hand_raise" }, ({ payload }: { payload: any }) => {
        setRaisedHands((prev) => prev.filter((h) => h.id !== payload.id));
      })
      .on("broadcast", { event: "student_leave_stage" }, ({ payload }: { payload: any }) => {
        setOnStageStudents((prev) => prev.filter((s) => s.id !== payload.id));
      })
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const users: any[] = [];
        Object.values(state).forEach((presences: any) => {
          presences.forEach((p: any) => {
            if (p.role === "student") users.push(p);
          });
        });
        setOnlineUsers(users);
      })
      .subscribe(async (status: any) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            user_id: user.id,
            name: tutorDisplayName,
            role: "tutor",
            sessionState: sessionStateRef.current,
            rulesEndsAt: rulesEndsAtRef.current,
            presentation: presentationRef.current,
          });
          channel.send({
            type: "broadcast",
            event: "session_state",
            payload: {
              state: sessionStateRef.current,
              rulesEndsAt: rulesEndsAtRef.current,
            },
          });
        }
      });

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
    };
  }, [resolvedParams.id, user, supabase, tutorDisplayName, fetchQaAndActivities]);

  // LiveKit AV Hooks
  const {
    localParticipant,
    isCameraEnabled,
    isMicrophoneEnabled,
    isScreenShareEnabled,
  } = useLocalParticipant();
  const isCameraOn = isCameraEnabled;
  const isMicOn = isMicrophoneEnabled;
  const isScreenSharing = isScreenShareEnabled;

  const tracks = useTracks([Track.Source.Camera, Track.Source.ScreenShare], {
    onlySubscribed: false,
  });
  const screenShareTrack = tracks.find(
    (t) => t.source === Track.Source.ScreenShare && t.participant.isLocal
  );
  const cameraTrack = tracks.find(
    (t) => t.source === Track.Source.Camera && t.participant.isLocal
  );

  const broadcastTutorMediaState = useCallback(
    (cam: boolean, screen: boolean) => {
      channelRef.current?.send({
        type: "broadcast",
        event: "tutor_state",
        payload: { isCameraOn: cam, isScreenSharing: screen },
      });
    },
    []
  );

  const toggleCamera = async () => {
    if (sessionState !== "live") {
      toast.error("Lanjutkan sesi terlebih dahulu sebelum menyalakan kamera.");
      return;
    }
    const next = !isCameraEnabled;
    await localParticipant.setCameraEnabled(next);
    broadcastTutorMediaState(next, isScreenSharing);
  };

  const toggleMic = async () => {
    if (sessionState !== "live") {
      toast.error("Lanjutkan sesi terlebih dahulu sebelum menyalakan mikrofon.");
      return;
    }
    await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
  };

  const toggleScreenShare = async () => {
    if (sessionState !== "live") {
      toast.error("Lanjutkan sesi terlebih dahulu sebelum membagikan layar.");
      return;
    }
    const next = !isScreenShareEnabled;
    await localParticipant.setScreenShareEnabled(next, { audio: true });
    broadcastTutorMediaState(isCameraOn, next);
  };

  const stopAllStreams = async () => {
    if (isCameraEnabled) await localParticipant.setCameraEnabled(false);
    if (isMicrophoneEnabled) await localParticipant.setMicrophoneEnabled(false);
    if (isScreenShareEnabled) await localParticipant.setScreenShareEnabled(false);
    broadcastTutorMediaState(false, false);
  };

  const persistSessionState = async (
    nextState: SessionState,
    nextRulesEndsAt?: number
  ) => {
    const resolvedRulesEndsAt =
      nextRulesEndsAt !== undefined
        ? nextRulesEndsAt
        : nextState === "live"
        ? rulesEndsAtRef.current
        : 0;

    setSessionState(nextState);
    sessionStateRef.current = nextState;
    setRulesEndsAt(resolvedRulesEndsAt);
    rulesEndsAtRef.current = resolvedRulesEndsAt;
    sessionStorage.setItem(
      `nto_rules_ends_${resolvedParams.id}`,
      String(resolvedRulesEndsAt)
    );

    channelRef.current?.send({
      type: "broadcast",
      event: "session_state",
      payload: { state: nextState, rulesEndsAt: resolvedRulesEndsAt },
    });

    if (user && channelRef.current) {
      try {
        await channelRef.current.track({
          user_id: user.id,
          name: tutorDisplayName,
          role: "tutor",
          sessionState: nextState,
          rulesEndsAt: resolvedRulesEndsAt,
          presentation: presentationRef.current,
        });
      } catch {
        // ignore tracking errors
      }
    }

    // Best-effort DB update (ignores silently if optional column missing)
    await supabase
      .from("center_schedules")
      .update({ online_session_state: nextState })
      .eq("id", resolvedParams.id);
  };

  const syncPresentation = useCallback(
    async (next: PresentationState, notifyStudents = false) => {
      setPresentation(next);
      presentationRef.current = next;

      channelRef.current?.send({
        type: "broadcast",
        event: "presentation_state",
        payload: { presentation: next, notify: notifyStudents },
      });

      if (user && channelRef.current) {
        try {
          await channelRef.current.track({
            user_id: user.id,
            name: tutorDisplayName,
            role: "tutor",
            sessionState: sessionStateRef.current,
            rulesEndsAt: rulesEndsAtRef.current,
            presentation: next,
          });
        } catch {
          // ignore
        }
      }
    },
    [user, tutorDisplayName]
  );

  const handleLaserMove = useCallback((point: LaserPoint) => {
    setLaserPoint(point);
    channelRef.current?.send({
      type: "broadcast",
      event: "presentation_laser",
      payload: point,
    });
  }, []);

  const handleSendAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyForm.message.trim()) {
      toast.error("Isi pesan notifikasi tidak boleh kosong!");
      return;
    }
    channelRef.current?.send({
      type: "broadcast",
      event: "tutor_announcement",
      payload: {
        title: notifyForm.title.trim() || "Notifikasi dari Tutor",
        message: notifyForm.message.trim(),
        sender: tutorDisplayName,
      },
    });
    toast.success("Pop-up notifikasi SweetAlert2 dikirim ke semua siswa!");
    setNotifyForm({ title: "", message: "" });
    setShowNotifyModal(false);
  };

  const handleTogglePause = async () => {
    if (sessionState === "ended") return;
    if (sessionState === "live") {
      setLaserPoint(null);
      await stopAllStreams();
      await persistSessionState("paused", 0);
      toast("Sesi dijeda — layar siswa menampilkan status jeda.", { icon: "⏸️" });
    } else {
      const nextRules = Date.now() + RULES_DURATION_MS;
      await persistSessionState("live", nextRules);
      toast.success("Sesi dilanjutkan! Menampilkan peraturan kelas selama 40 detik.");
    }
  };

  const handleSkipRules = async () => {
    await persistSessionState("live", 0);
    toast.success("Tampilan peraturan dilewati.");
  };

  const handleEndClass = async () => {
    setShowEndConfirm(false);
    setLaserPoint(null);
    if (presentationRef.current.active) {
      await syncPresentation({ ...presentationRef.current, active: false }, false);
    }
    await stopAllStreams();
    await persistSessionState("ended", 0);
    toast.success("Kelas selesai! Pop-up rating otomatis dikirim ke siswa.");
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg: ChatMessage = {
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      sender: tutorDisplayName,
      text: chatInput.trim(),
      time: new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }),
      isHost: true,
    };
    setMessages((prev) => [...prev, msg]);
    channelRef.current?.send({ type: "broadcast", event: "chat", payload: msg });
    setChatInput("");
  };

  const handlePushPoll = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pollForm.question.trim()) {
      toast.error("Pertanyaan tidak boleh kosong!");
      return;
    }
    const validOptions = pollForm.options.filter((o) => o.trim() !== "");
    if (validOptions.length < 2) {
      toast.error("Berikan minimal 2 pilihan jawaban!");
      return;
    }

    setPollResults({});
    setActivePollMeta({ question: pollForm.question, options: validOptions });
    channelRef.current?.send({
      type: "broadcast",
      event: "poll",
      payload: {
        question: pollForm.question,
        options: validOptions,
      },
    });
    toast.success("Polling langsung dikirim ke layar siswa!");
  };

  const handleMarkQaAnswered = async (qaId: string, current: boolean) => {
    await supabase
      .from("class_qa_board")
      .update({ is_answered: !current })
      .eq("id", qaId);
    setQaList((prev) =>
      prev.map((q) => (q.id === qaId ? { ...q, is_answered: !current } : q))
    );
  };

  const handleAcceptStage = (student: { id: string; studentName: string }) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "accept_hand_raise",
      payload: { id: student.id },
    });
    setRaisedHands((prev) => prev.filter((h) => h.id !== student.id));
    setOnStageStudents((prev) =>
      prev.some((s) => s.id === student.id) ? prev : [...prev, student]
    );
    toast.success(`${student.studentName} diizinkan naik ke panggung!`);
  };

  const handleRemoveFromStage = (studentId: string) => {
    channelRef.current?.send({
      type: "broadcast",
      event: "remove_from_stage",
      payload: { id: studentId },
    });
    setOnStageStudents((prev) => prev.filter((s) => s.id !== studentId));
    toast("Siswa diturunkan dari panggung.");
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

  const togglePanel = (tab: PanelTab) => {
    setActivePanel((prev) => (prev === tab ? null : tab));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#121418] text-white flex flex-col items-center justify-center">
        <CenterLoader size="lg" />
        <p className="text-slate-400 mt-4 animate-pulse font-medium">
          Menyiapkan Ruangan NIA Tutoring Online...
        </p>
      </div>
    );
  }

  if (!schedule) return null;

  const unansweredQaCount = qaList.filter((q) => !q.is_answered).length;
  const totalNotifications = raisedHands.length;

  const isShowingNonVideoScreen =
    sessionState === "ended" ||
    sessionState === "paused" ||
    rulesSecondsLeft > 0 ||
    (!isScreenSharing && !isCameraOn && !presentation.active);
  const shouldPlayLofi = isShowingNonVideoScreen && !isMicOn;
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
      {/* Audio Renderer for on-stage students */}
      <RoomAudioRenderer />

      {/* Top Zoom-style Header */}
      <header className="h-14 border-b border-white/10 bg-[#1B1D22]/95 backdrop-blur-md flex items-center justify-between px-3 sm:px-5 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={() => router.back()}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors shrink-0"
            title="Kembali ke Workspace"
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
              NIA Tutoring Online • Host: {tutorDisplayName}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-300">
            <Users className="w-3.5 h-3.5 text-emerald-400" />
            <span>{onlineUsers.length} Siswa</span>
          </div>
          <button
            onClick={toggleFullscreen}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/15 flex items-center justify-center transition-colors"
            title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4 text-slate-200" />
            ) : (
              <Maximize2 className="w-4 h-4 text-slate-200" />
            )}
          </button>
        </div>
      </header>

      {/* Main Content Stage + Toggleable Side Panel */}
      <div className="flex-1 min-h-0 flex relative overflow-hidden">
        {/* Center Dominant Stage */}
        <main className="flex-1 min-w-0 relative bg-black flex items-center justify-center p-2 sm:p-4 overflow-hidden">
          <NtoLofiPlayer shouldPlay={shouldPlayLofi} label={lofiLabel} />

          {/* PRIORITY 1: CLASS ENDED GIF */}
          {sessionState === "ended" ? (
            <div className="w-full h-full relative flex items-center justify-center bg-black rounded-2xl overflow-hidden border border-white/10">
              <img
                src="/tampilan-nto/kelas-selesai.gif"
                alt="Kelas Selesai"
                className="w-full h-full object-contain"
              />
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-white/15 px-5 py-3 rounded-2xl shadow-2xl flex flex-wrap items-center justify-center gap-4">
                <div className="text-xs sm:text-sm font-bold text-emerald-400 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Kelas telah diakhiri. Pop-up rating dikirim ke siswa.
                </div>
                <Button
                  size="sm"
                  onClick={() => router.push(`/tutor/schedules/${resolvedParams.id}`)}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl"
                >
                  Kembali ke Workspace
                </Button>
              </div>
            </div>
          ) : sessionState === "paused" ? (
            /* PRIORITY 2: PAUSED GIF */
            <div className="w-full h-full relative flex items-center justify-center bg-black rounded-2xl overflow-hidden border border-amber-500/30">
              <img
                src="/tampilan-nto/kelas-dijeda.gif"
                alt="Kelas Dijeda"
                className="w-full h-full object-contain"
              />
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-amber-500/30 px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-4">
                <span className="text-xs sm:text-sm font-bold text-amber-300">
                  Sesi sedang dijeda sementara
                </span>
                <Button
                  size="sm"
                  onClick={handleTogglePause}
                  className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-black rounded-xl"
                >
                  <PlayCircle className="w-4 h-4 mr-1.5" /> Lanjutkan Sesi
                </Button>
              </div>
            </div>
          ) : rulesSecondsLeft > 0 ? (
            /* PRIORITY 3: PERATURAN 40 DETIK */
            <div className="w-full h-full relative flex items-center justify-center bg-black rounded-2xl overflow-hidden border border-indigo-500/30">
              <img
                src="/tampilan-nto/peraturan.webp"
                alt="Peraturan Kelas NIA Tutoring Online"
                className="w-full h-full object-contain"
              />
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-indigo-400/30 px-4 py-2.5 rounded-2xl shadow-2xl flex flex-wrap items-center justify-center gap-3 max-w-[94%]">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white">
                  <ShieldCheck className="w-4 h-4 text-indigo-400 shrink-0" />
                  <span>Peraturan Kelas</span>
                  <span className="px-2 py-0.5 rounded-lg bg-indigo-500/20 text-indigo-300 font-black tabular-nums border border-indigo-400/30">
                    00:{String(rulesSecondsLeft).padStart(2, "0")}
                  </span>
                </div>
                <span className="hidden md:inline text-xs text-slate-300">
                  • Anda bisa menyalakan Kamera/Share Screen sekarang (otomatis tampil saat waktu habis)
                </span>
                <Button
                  size="sm"
                  onClick={handleSkipRules}
                  className="bg-white/10 hover:bg-white/20 text-white font-bold rounded-xl text-xs h-8 border border-white/15"
                >
                  <SkipForward className="w-3.5 h-3.5 mr-1" /> Lewati
                </Button>
              </div>
            </div>
          ) : (
            /* PRIORITY 4 / 5 / 6: LIVE STAGE */
            <div className="w-full h-full relative bg-[#0B0D11] rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center">
              {/* PRIORITY 4: Canva / Synced Slide Presentation */}
              {presentation.active ? (
                <CanvaPresentationStage
                  presentation={presentation}
                  isTutor={true}
                  laserPoint={laserPoint}
                  onUpdatePresentation={(patch) =>
                    syncPresentation({ ...presentationRef.current, ...patch }, false)
                  }
                  onStopPresentation={() => {
                    setLaserPoint(null);
                    syncPresentation(
                      { ...presentationRef.current, active: false },
                      false
                    );
                  }}
                  onOpenChangeModal={() => setShowCanvaModal(true)}
                  onLaserMove={handleLaserMove}
                />
              ) : (
                <>
                  {/* Screen Share (Largest when active) */}
                  {isScreenSharing && screenShareTrack && (
                    <div className="w-full h-full relative bg-black">
                      <VideoTrack
                        trackRef={screenShareTrack}
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute top-3 left-3 bg-emerald-600/90 backdrop-blur-md px-3 py-1.5 rounded-lg text-white flex items-center gap-2 shadow-md">
                        <MonitorUp className="w-4 h-4" />
                        <span className="text-xs font-bold">Anda Sedang Share Screen</span>
                      </div>
                    </div>
                  )}

                  {/* Waiting State GIF when neither Presentation, Screen Share, nor Camera is active */}
                  {!isScreenSharing && !isCameraOn && (
                    <div className="w-full h-full relative flex items-center justify-center bg-black">
                      <img
                        src="/tampilan-nto/tunggu-sebentar.gif"
                        alt="Menunggu Tutor Menyalakan Kamera atau Share Screen"
                        className="w-full h-full object-contain"
                      />
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-[#1B1D22]/90 backdrop-blur-md border border-white/15 px-4 py-2.5 rounded-2xl shadow-2xl flex flex-wrap items-center justify-center gap-3 max-w-[92%]">
                        <span className="text-xs text-slate-300 font-medium text-center">
                          Siswa melihat layar tunggu. Nyalakan kamera, share screen, atau presentasi Canva.
                        </span>
                        <div className="flex flex-wrap gap-2 justify-center">
                          <Button
                            size="sm"
                            onClick={toggleCamera}
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs h-8"
                          >
                            <Video className="w-3.5 h-3.5 mr-1.5" /> Nyalakan Kamera
                          </Button>
                          <Button
                            size="sm"
                            onClick={toggleScreenShare}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs h-8"
                          >
                            <MonitorUp className="w-3.5 h-3.5 mr-1.5" /> Share Screen
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => setShowCanvaModal(true)}
                            className="bg-purple-600 hover:bg-purple-700 text-white font-bold rounded-xl text-xs h-8"
                          >
                            <Presentation className="w-3.5 h-3.5 mr-1.5" /> Canva / Slide
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Camera: PiP if Screen Sharing or Presentation active, Full Stage if Camera Only */}
              {isCameraOn && cameraTrack && (
                <Draggable
                  nodeRef={pipRef}
                  bounds="parent"
                  disabled={!isScreenSharing && !presentation.active}
                >
                  <div
                    ref={pipRef}
                    className={cn(
                      "relative bg-slate-900 overflow-hidden shadow-2xl border border-white/20",
                      isScreenSharing || presentation.active
                        ? "absolute bottom-14 right-4 w-40 sm:w-52 aspect-video rounded-xl z-20 ring-2 ring-white/30 cursor-move"
                        : "w-full h-full rounded-2xl"
                    )}
                  >
                    <VideoTrack
                      trackRef={cameraTrack}
                      className={cn(
                        "w-full h-full",
                        isScreenSharing || presentation.active
                          ? "object-cover scale-x-[-1]"
                          : "object-contain scale-x-[-1]"
                      )}
                    />
                    <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur px-2.5 py-1 rounded-lg text-white text-xs font-bold flex items-center gap-1.5 pointer-events-none">
                      {!isMicOn && <MicOff className="w-3 h-3 text-red-400" />}
                      <span>{tutorDisplayName} (Anda)</span>
                    </div>
                  </div>
                </Draggable>
              )}
            </div>
          )}
        </main>

        {/* Toggleable Zoom-Style Right Drawer */}
        {activePanel && (
          <aside className="fixed sm:static inset-y-14 right-0 w-full sm:w-88 md:w-96 bg-[#1B1D22] border-l border-white/10 flex flex-col shrink-0 z-30 shadow-2xl animate-in slide-in-from-right-4 duration-200">
            {/* Drawer Header */}
            <div className="h-12 px-4 border-b border-white/10 flex items-center justify-between bg-[#22252C]">
              <h3 className="font-bold text-sm text-white flex items-center gap-2">
                {activePanel === "chat" && (
                  <>
                    <MessageSquare className="w-4 h-4 text-blue-400" /> Live Chat
                  </>
                )}
                {activePanel === "qa" && (
                  <>
                    <HelpCircle className="w-4 h-4 text-indigo-400" /> Tanya Tutor ({qaList.length})
                  </>
                )}
                {activePanel === "activities" && (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-400" /> Aktivitas Kelas
                  </>
                )}
                {activePanel === "participants" && (
                  <>
                    <Users className="w-4 h-4 text-emerald-400" /> Peserta & Panggung ({onlineUsers.length})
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

            {/* CHAT TAB */}
            {activePanel === "chat" && (
              <>
                <div className="flex-1 p-4 overflow-y-auto space-y-3 select-text">
                  {messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-10">
                      <MessageSquare className="w-10 h-10 mb-2 opacity-30" />
                      <p className="text-sm font-medium">Belum ada pesan di ruang kelas.</p>
                    </div>
                  ) : (
                    messages.map((msg) => (
                      <div
                        key={msg.id}
                        className={cn(
                          "max-w-[88%] p-3 rounded-2xl text-sm",
                          msg.isHost
                            ? "bg-blue-600 text-white ml-auto rounded-br-sm"
                            : "bg-white/10 text-slate-100 mr-auto rounded-bl-sm"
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
                    placeholder="Kirim pesan ke semua peserta..."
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

            {/* TANYA TUTOR (Q&A) TAB */}
            {activePanel === "qa" && (
              <div className="flex-1 p-4 overflow-y-auto space-y-3 select-text">
                {qaList.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 py-10">
                    <HelpCircle className="w-10 h-10 mb-2 opacity-30" />
                    <p className="text-sm font-medium">Belum ada pertanyaan dari siswa.</p>
                  </div>
                ) : (
                  qaList.map((q) => (
                    <div
                      key={q.id}
                      className={cn(
                        "p-3.5 rounded-2xl border transition-all",
                        q.is_answered
                          ? "bg-white/5 border-white/10 opacity-70"
                          : "bg-indigo-950/50 border-indigo-500/40"
                      )}
                    >
                      <div className="flex justify-between items-center mb-1.5">
                        <span className="text-xs font-bold text-indigo-300">
                          {q.profiles?.full_name || "Anonim"}
                        </span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(q.created_at).toLocaleTimeString("id-ID", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-white mb-3 break-words">{q.question}</p>
                      <Button
                        size="sm"
                        onClick={() => handleMarkQaAnswered(q.id, q.is_answered)}
                        className={cn(
                          "w-full h-8 text-xs font-bold rounded-xl",
                          q.is_answered
                            ? "bg-white/10 hover:bg-white/15 text-slate-300"
                            : "bg-indigo-600 hover:bg-indigo-700 text-white"
                        )}
                      >
                        {q.is_answered ? "Tandai Belum Terjawab" : "Tandai Sudah Terjawab"}
                      </Button>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* AKTIVITAS & POLLING TAB */}
            {activePanel === "activities" && (
              <div className="flex-1 p-4 overflow-y-auto space-y-5 select-text">
                {/* Live Poll Creator */}
                <div className="bg-[#22252C] border border-white/10 rounded-2xl p-4 space-y-3">
                  <h4 className="text-xs font-black uppercase tracking-wider text-amber-400">
                    Kirim Polling Cepat
                  </h4>
                  <form onSubmit={handlePushPoll} className="space-y-2.5">
                    <textarea
                      value={pollForm.question}
                      onChange={(e) =>
                        setPollForm({ ...pollForm, question: e.target.value })
                      }
                      placeholder="Pertanyaan polling cepat..."
                      className="w-full p-2.5 rounded-xl bg-[#121418] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 min-h-[64px]"
                    />
                    <div className="space-y-1.5">
                      {pollForm.options.map((opt, idx) => (
                        <input
                          key={idx}
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const next = [...pollForm.options];
                            next[idx] = e.target.value;
                            setPollForm({ ...pollForm, options: next });
                          }}
                          placeholder={`Pilihan ${idx + 1}`}
                          className="w-full px-3 py-2 rounded-xl bg-[#121418] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setPollForm({ ...pollForm, options: [...pollForm.options, ""] })
                        }
                        className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Tambah Pilihan
                      </button>
                      <Button
                        type="submit"
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl h-8"
                      >
                        Kirim Polling
                      </Button>
                    </div>
                  </form>

                  {activePollMeta && (
                    <div className="pt-3 border-t border-white/10 space-y-1.5">
                      <p className="text-[11px] font-bold text-slate-300">
                        Hasil: {activePollMeta.question}
                      </p>
                      {activePollMeta.options.map((opt, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between items-center text-xs bg-[#121418] px-2.5 py-1.5 rounded-lg"
                        >
                          <span className="truncate pr-2 text-slate-200">{opt}</span>
                          <span className="font-bold text-amber-400">
                            {pollResults[idx] || 0} suara
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Session Activities List */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">
                      Paket Aktivitas Sesi ({cbtPackages.length})
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        window.open(`/tutor/schedules/${resolvedParams.id}`, "_blank")
                      }
                      className="text-[11px] font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1"
                    >
                      Kelola di Workspace <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>

                  {cbtPackages.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-slate-400">
                      Belum ada paket CBT / aktivitas di jadwal ini.
                    </div>
                  ) : (
                    cbtPackages.map((pkg) => (
                      <div
                        key={pkg.id}
                        className="p-3 rounded-2xl bg-[#22252C] border border-white/10 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-xs font-bold text-white line-clamp-2">
                            {pkg.title}
                          </p>
                          <span
                            className={cn(
                              "text-[10px] font-black uppercase px-2 py-0.5 rounded-full shrink-0",
                              pkg.status === "active"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : "bg-white/10 text-slate-400"
                            )}
                          >
                            {pkg.status}
                          </span>
                        </div>
                        {pkg.status === "active" && (
                          <Button
                            size="sm"
                            onClick={() => {
                              channelRef.current?.send({
                                type: "broadcast",
                                event: "activity_alert",
                                payload: { title: pkg.title, id: pkg.id },
                              });
                              toast.success("Notifikasi aktivitas dikirim ke siswa!");
                            }}
                            className="w-full h-7 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg"
                          >
                            <Bell className="w-3 h-3 mr-1.5" /> Ingatkan Siswa Kerjakan
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* PESERTA & PANGGUNG TAB */}
            {activePanel === "participants" && (
              <div className="flex-1 p-4 overflow-y-auto space-y-4 select-text">
                {raisedHands.length > 0 && (
                  <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-black text-amber-300 flex items-center gap-1.5">
                      <Hand className="w-3.5 h-3.5" /> Permintaan Naik Panggung ({raisedHands.length})
                    </p>
                    {raisedHands.map((h) => (
                      <div
                        key={h.id}
                        className="flex items-center justify-between gap-2 bg-[#121418] p-2.5 rounded-xl"
                      >
                        <span className="text-xs font-bold text-white truncate">
                          {h.studentName}
                        </span>
                        <div className="flex gap-1.5 shrink-0">
                          <button
                            onClick={() => handleAcceptStage(h)}
                            className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 px-2.5 py-1 rounded-lg text-[11px] font-black"
                          >
                            Naikkan
                          </button>
                          <button
                            onClick={() =>
                              setRaisedHands((prev) => prev.filter((r) => r.id !== h.id))
                            }
                            className="bg-white/10 hover:bg-white/20 text-slate-300 px-2 py-1 rounded-lg text-[11px] font-bold"
                          >
                            Tolak
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {onStageStudents.length > 0 && (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-2xl p-3 space-y-2">
                    <p className="text-xs font-black text-emerald-300">
                      Sedang di Panggung ({onStageStudents.length})
                    </p>
                    {onStageStudents.map((s) => (
                      <div
                        key={s.id}
                        className="flex items-center justify-between gap-2 bg-[#121418] p-2.5 rounded-xl"
                      >
                        <span className="text-xs font-bold text-white truncate">
                          {s.studentName}
                        </span>
                        <button
                          onClick={() => handleRemoveFromStage(s.id)}
                          className="bg-red-500/20 hover:bg-red-500/30 text-red-300 px-2.5 py-1 rounded-lg text-[11px] font-bold shrink-0"
                        >
                          Turunkan
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="space-y-2">
                  <p className="text-xs font-black uppercase tracking-wider text-slate-400">
                    Siswa Hadir Online ({onlineUsers.length})
                  </p>
                  {onlineUsers.length === 0 ? (
                    <div className="p-6 text-center bg-white/5 rounded-2xl text-xs text-slate-400">
                      Belum ada siswa yang masuk ke room online.
                    </div>
                  ) : (
                    onlineUsers.map((u, idx) => (
                      <div
                        key={u.user_id || idx}
                        className="flex items-center justify-between p-2.5 bg-white/5 border border-white/10 rounded-xl"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-blue-500/20 text-blue-300 flex items-center justify-center shrink-0">
                            <UserCircle2 className="w-5 h-5" />
                          </div>
                          <span className="text-xs font-bold text-slate-100 truncate">
                            {u.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded-full">
                          Online
                        </span>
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
        <div className="flex items-center gap-1.5 sm:gap-2.5 overflow-x-auto no-scrollbar py-1">
          {/* Mic */}
          <button
            onClick={toggleMic}
            disabled={sessionState !== "live"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[60px] sm:min-w-[68px] h-14 px-2 rounded-xl transition-all",
              sessionState !== "live" && "opacity-40 cursor-not-allowed",
              isMicOn
                ? "bg-white/10 hover:bg-white/15 text-white"
                : "bg-red-500/20 hover:bg-red-500/30 text-red-400"
            )}
          >
            {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            <span className="text-[10px] font-bold mt-1">
              {isMicOn ? "Mic On" : "Mute"}
            </span>
          </button>

          {/* Camera */}
          <button
            onClick={toggleCamera}
            disabled={sessionState !== "live"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[60px] sm:min-w-[68px] h-14 px-2 rounded-xl transition-all",
              sessionState !== "live" && "opacity-40 cursor-not-allowed",
              isCameraOn
                ? "bg-white/10 hover:bg-white/15 text-white"
                : "bg-red-500/20 hover:bg-red-500/30 text-red-400"
            )}
          >
            {isCameraOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
            <span className="text-[10px] font-bold mt-1">
              {isCameraOn ? "Kamera On" : "Start Cam"}
            </span>
          </button>

          {/* Share Screen */}
          <button
            onClick={toggleScreenShare}
            disabled={sessionState !== "live"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[72px] sm:min-w-[82px] h-14 px-2 rounded-xl transition-all",
              sessionState !== "live" && "opacity-40 cursor-not-allowed",
              isScreenSharing
                ? "bg-emerald-500 text-slate-950 shadow-lg shadow-emerald-500/25"
                : "bg-white/10 hover:bg-white/15 text-emerald-400"
            )}
          >
            <MonitorUp className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
              {isScreenSharing ? "Stop Share" : "Share Screen"}
            </span>
          </button>

          {/* Canva / Slide */}
          <button
            onClick={() => setShowCanvaModal(true)}
            disabled={sessionState !== "live"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[72px] sm:min-w-[82px] h-14 px-2 rounded-xl transition-all",
              sessionState !== "live" && "opacity-40 cursor-not-allowed",
              presentation.active
                ? "bg-purple-600 text-white shadow-lg shadow-purple-500/25"
                : "bg-white/10 hover:bg-white/15 text-purple-300"
            )}
          >
            <Presentation className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
              Canva / Slide
            </span>
          </button>

          {/* Kirim Notifikasi Pop-up */}
          <button
            onClick={() => setShowNotifyModal(true)}
            disabled={sessionState === "ended"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[66px] sm:min-w-[76px] h-14 px-2 rounded-xl transition-all",
              sessionState === "ended" && "opacity-40 cursor-not-allowed",
              "bg-white/10 hover:bg-white/15 text-sky-300"
            )}
          >
            <Megaphone className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
              Notifikasi
            </span>
          </button>

          <div className="w-px h-8 bg-white/10 mx-0.5 shrink-0" />

          {/* Pause / Resume */}
          <button
            onClick={handleTogglePause}
            disabled={sessionState === "ended"}
            className={cn(
              "flex flex-col items-center justify-center min-w-[64px] sm:min-w-[76px] h-14 px-2 rounded-xl transition-all",
              sessionState === "ended" && "opacity-40 cursor-not-allowed",
              sessionState === "paused"
                ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/25"
                : "bg-white/10 hover:bg-white/15 text-amber-300"
            )}
          >
            {sessionState === "paused" ? (
              <PlayCircle className="w-5 h-5" />
            ) : (
              <PauseCircle className="w-5 h-5" />
            )}
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">
              {sessionState === "paused" ? "Lanjutkan" : "Jeda Sesi"}
            </span>
          </button>

          {/* Live Chat */}
          <button
            onClick={() => togglePanel("chat")}
            className={cn(
              "relative flex flex-col items-center justify-center min-w-[62px] sm:min-w-[72px] h-14 px-2 rounded-xl transition-all",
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

          {/* Tanya Tutor */}
          <button
            onClick={() => togglePanel("qa")}
            className={cn(
              "relative flex flex-col items-center justify-center min-w-[66px] sm:min-w-[76px] h-14 px-2 rounded-xl transition-all",
              activePanel === "qa"
                ? "bg-indigo-600 text-white"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <HelpCircle className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1 whitespace-nowrap">Tanya Tutor</span>
            {unansweredQaCount > 0 && (
              <span className="absolute top-1.5 right-2 bg-amber-500 text-slate-950 text-[9px] font-black min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center">
                {unansweredQaCount}
              </span>
            )}
          </button>

          {/* Aktivitas */}
          <button
            onClick={() => togglePanel("activities")}
            className={cn(
              "flex flex-col items-center justify-center min-w-[62px] sm:min-w-[72px] h-14 px-2 rounded-xl transition-all",
              activePanel === "activities"
                ? "bg-amber-500 text-slate-950"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <Sparkles className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1">Aktivitas</span>
          </button>

          {/* Peserta & Panggung */}
          <button
            onClick={() => togglePanel("participants")}
            className={cn(
              "relative flex flex-col items-center justify-center min-w-[62px] sm:min-w-[72px] h-14 px-2 rounded-xl transition-all",
              activePanel === "participants"
                ? "bg-emerald-600 text-white"
                : "bg-white/10 hover:bg-white/15 text-slate-200"
            )}
          >
            <Users className="w-5 h-5" />
            <span className="text-[10px] font-bold mt-1">
              Peserta ({onlineUsers.length})
            </span>
            {totalNotifications > 0 && (
              <span className="absolute top-1.5 right-2 bg-amber-400 text-slate-950 text-[9px] font-black min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center animate-bounce">
                {totalNotifications}
              </span>
            )}
          </button>
        </div>

        {/* End Class Button */}
        <Button
          onClick={() => {
            if (sessionState === "ended") {
              router.push(`/tutor/schedules/${resolvedParams.id}`);
            } else {
              setShowEndConfirm(true);
            }
          }}
          className="bg-red-600 hover:bg-red-700 text-white font-black h-11 px-3 sm:px-5 rounded-xl shrink-0 shadow-lg shadow-red-600/20 flex items-center gap-2"
        >
          <PhoneOff className="w-4 h-4" />
          <span className="hidden sm:inline">
            {sessionState === "ended" ? "Keluar Room" : "Akhiri Kelas"}
          </span>
        </Button>
      </footer>

      {/* End Class Confirmation Modal */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-[200] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1E2028] border border-white/15 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center shrink-0">
                <PhoneOff className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-black text-white">Akhiri Sesi Kelas?</h3>
                <p className="text-xs text-slate-400">
                  Kamera & share screen akan dimatikan. Layar semua siswa akan menampilkan animasi Kelas Selesai dan memunculkan pop-up rating sesi.
                </p>
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button
                variant="secondary"
                onClick={() => setShowEndConfirm(false)}
                className="bg-white/10 hover:bg-white/20 text-white border-none rounded-xl font-bold"
              >
                Batal
              </Button>
              <Button
                onClick={handleEndClass}
                className="bg-red-600 hover:bg-red-700 text-white rounded-xl font-black"
              >
                Ya, Akhiri Kelas
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Canva / Slide Share Modal */}
      <CanvaShareModal
        isOpen={showCanvaModal}
        onClose={() => setShowCanvaModal(false)}
        scheduleId={resolvedParams.id}
        currentPresentation={presentation}
        onStartPresentation={(next) => {
          setLaserPoint(null);
          syncPresentation(next, true);
          toast.success("Presentasi ditampilkan di panggung utama semua peserta!");
        }}
      />

      {/* Send SweetAlert2 Announcement Modal */}
      {showNotifyModal && (
        <div className="fixed inset-0 z-[220] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1E2028] border border-white/15 rounded-3xl p-6 w-full max-w-md shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-sky-500/20 text-sky-400 flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Kirim Pop-up Notifikasi</h3>
                  <p className="text-[11px] text-slate-400">
                    Muncul sebagai pop-up SweetAlert2 di layar semua siswa
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNotifyModal(false)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSendAnnouncement} className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Judul Notifikasi (Opsional)
                </label>
                <input
                  type="text"
                  value={notifyForm.title}
                  onChange={(e) =>
                    setNotifyForm({ ...notifyForm, title: e.target.value })
                  }
                  placeholder="Contoh: Instruksi Penting"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121418] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Isi Pesan <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={notifyForm.message}
                  onChange={(e) =>
                    setNotifyForm({ ...notifyForm, message: e.target.value })
                  }
                  placeholder="Tulis pengumuman atau arahan untuk siswa..."
                  className="w-full p-3 rounded-xl bg-[#121418] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500 min-h-[100px]"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setShowNotifyModal(false)}
                  className="bg-white/10 hover:bg-white/20 text-white border-none rounded-xl font-bold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="bg-sky-600 hover:bg-sky-700 text-white rounded-xl font-black"
                >
                  Kirim Pop-up Sekarang
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TutorOnlineClassStage({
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
          profile?.full_name || (user as any)?.user_metadata?.full_name || "Tutor",
        participantId: user?.id,
        isTutor: true,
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
      <TutorOnlineClassStageInner params={params} />
    </LiveKitRoom>
  );
}
