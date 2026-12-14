"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { CenterLoader } from "@/components/ui/center-loader";
import { NtoLofiPlayer } from "@/components/online/NtoLofiPlayer";
import {
  CanvaPresentationStage,
  CanvaShareModal,
  PresentationState,
  LaserPoint,
} from "@/components/online/CanvaPresentationStage";
import { NtoSwal } from "@/lib/nto-swal";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";
import {
  LiveKitRoom,
  useLocalParticipant,
  VideoTrack,
  useTracks,
  RoomAudioRenderer,
  TrackReference,
} from "@livekit/components-react";
import { Track } from "livekit-client";
import "@livekit/components-styles";
import {
  ChevronLeft,
  Video,
  VideoOff,
  Mic,
  MicOff,
  MonitorUp,
  MessageSquare,
  Users,
  PauseCircle,
  PlayCircle,
  PhoneOff,
  Presentation,
  Send,
  X,
  Star,
  Sparkles,
  CheckCircle2,
  ShieldAlert,
  Globe,
  Lock,
} from "lucide-react";

type SessionState = "live" | "paused" | "ended";
type PanelTab = "chat" | "participants" | null;

interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  time: string;
  isTutor?: boolean;
}

interface ClinicOnlineRoomProps {
  clinicId: string;
  role: "student" | "tutor";
  backUrl: string;
}

function ClinicOnlineStageInner({
  clinic,
  participants,
  clinicId,
  role,
  backUrl,
}: {
  clinic: any;
  participants: any[];
  clinicId: string;
  role: "student" | "tutor";
  backUrl: string;
}) {
  const router = useRouter();
  const { user, profile } = useAuth();
  const supabase = createClient();
  const isTutor = role === "tutor";

  const [sessionState, setSessionState] = useState<SessionState>(
    clinic?.status === "completed" ? "ended" : "live"
  );
  const [activePanel, setActivePanel] = useState<PanelTab>(null);
  const [unreadChat, setUnreadChat] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [onlineUsers, setOnlineUsers] = useState<any[]>([]);
  const [showEndConfirm, setShowEndConfirm] = useState(false);

  // Canva/PDF Presentation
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

  // Rating modal when session ends (for students)
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [selectedRating, setSelectedRating] = useState(0);
  const [ratingHover, setRatingHover] = useState(0);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingDone, setRatingDone] = useState(false);

  const channelRef = useRef<any>(null);
  const chatChannelRef = useRef<any>(null);
  const activePanelRef = useRef<PanelTab>(activePanel);
  const { localParticipant, isCameraEnabled, isMicrophoneEnabled, isScreenShareEnabled } =
    useLocalParticipant();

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

  const appendUniqueChat = useCallback((incoming: ChatMessage, countUnread = false) => {
    if (!incoming?.id) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === incoming.id)) return prev;
      if (countUnread && activePanelRef.current !== "chat") {
        setUnreadChat((c) => c + 1);
      }
      return [...prev, incoming];
    });
  }, []);

  useEffect(() => {
    activePanelRef.current = activePanel;
    if (activePanel === "chat") setUnreadChat(0);
  }, [activePanel]);

  useEffect(() => {
    presentationRef.current = presentation;
  }, [presentation]);

  // Pre-check if student already rated
  useEffect(() => {
    if (isTutor || !profile?.id || !clinic) return;
    if (clinic.student_id === profile.id && clinic.rating) {
      setRatingDone(true);
      setSelectedRating(clinic.rating);
      return;
    }
    const myPart = participants.find((p) => p.student_id === profile.id);
    if (myPart?.rating) {
      setRatingDone(true);
      setSelectedRating(myPart.rating);
    }
  }, [isTutor, profile?.id, clinic, participants]);

  // Supabase Realtime channel for clinic room state, chat, presence, and presentation
  useEffect(() => {
    if (!clinicId || !user) return;
    const channel = supabase.channel(`clinic_online_${clinicId}`, {
      config: { presence: { key: user.id } },
    });

    channelRef.current = channel;

    channel
      .on("presence", { event: "sync" }, () => {
        const state = channel.presenceState();
        const users: any[] = [];
        Object.keys(state).forEach((k) => {
          if (state[k]?.[0]) users.push(state[k][0]);
        });
        setOnlineUsers(users);
      })
      .on("broadcast", { event: "chat" }, ({ payload }: { payload: ChatMessage }) => {
        appendUniqueChat(payload, true);
      })
      .on("broadcast", { event: "session_state" }, ({ payload }: { payload: { state?: SessionState } }) => {
        if (!payload?.state) return;
        setSessionState(payload.state);
        if (payload.state === "paused") {
          toast("Tutor menjeda sesi Klinik Online.", { icon: "⏸️" });
        } else if (payload.state === "live") {
          toast.success("Sesi Klinik Online dilanjutkan!");
        } else if (payload.state === "ended") {
          toast("Klinik Tutor Online telah diakhiri.", { icon: "🎓" });
          if (!isTutor) {
            setRatingModalOpen(true);
          }
        }
      })
      .on("broadcast", { event: "presentation_sync" }, ({ payload }: { payload: PresentationState }) => {
        if (payload) setPresentation(payload);
      })
      .on("broadcast", { event: "laser_move" }, ({ payload }: { payload: LaserPoint }) => {
        setLaserPoint(payload);
      })
      .on("broadcast", { event: "request_sync" }, () => {
        if (isTutor) {
          channel.send({
            type: "broadcast",
            event: "session_state",
            payload: { state: sessionState },
          });
          if (presentationRef.current.active) {
            channel.send({
              type: "broadcast",
              event: "presentation_sync",
              payload: presentationRef.current,
            });
          }
        }
      })
      .subscribe(async (status: string) => {
        if (status === "SUBSCRIBED") {
          await channel.track({
            id: user.id,
            name: profile?.full_name || "Peserta",
            role,
          });
          if (!isTutor) {
            channel.send({
              type: "broadcast",
              event: "request_sync",
              payload: {},
            });
          }
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clinicId, user?.id, isTutor]);

  // Load persisted chat history + sync with ClinicChatPanel channel
  useEffect(() => {
    if (!clinicId || !user?.id) return;
    let active = true;

    const loadPersistedChat = async () => {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(
          `/api/clinics/messages?clinicId=${encodeURIComponent(clinicId)}`,
          { headers }
        );
        const data = await res.json().catch(() => ({}));
        if (!active || !res.ok || !Array.isArray(data.messages)) return;

        const mapped: ChatMessage[] = data.messages.map((m: any) => ({
          id: m.id,
          sender: m.sender?.full_name || "Peserta",
          text: m.message,
          time: m.created_at
            ? new Date(m.created_at).toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })
            : "",
          isTutor: m.sender_role === "tutor",
        }));

        setMessages((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const merged = [...mapped];
          prev.forEach((p) => {
            if (!mapped.some((m) => m.id === p.id) && existingIds.has(p.id)) {
              merged.push(p);
            }
          });
          return merged;
        });
      } catch {
        // ignore
      }
    };

    loadPersistedChat();

    const chatChannel = supabase.channel(`clinic_chat_${clinicId}`);
    chatChannelRef.current = chatChannel;

    chatChannel
      .on("broadcast", { event: "chat" }, ({ payload }: { payload: any }) => {
        if (!payload?.id) return;
        appendUniqueChat(
          {
            id: payload.id,
            sender: payload.sender?.full_name || "Peserta",
            text: payload.message || "",
            time: payload.created_at
              ? new Date(payload.created_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "",
            isTutor: payload.sender_role === "tutor",
          },
          payload.sender_id !== user.id
        );
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(chatChannel);
      chatChannelRef.current = null;
    };
  }, [clinicId, user?.id, supabase, getAuthHeaders, appendUniqueChat]);

  const tracks = useTracks([
    { source: Track.Source.Camera, withPlaceholder: false },
    { source: Track.Source.ScreenShare, withPlaceholder: false },
  ]).filter((t): t is TrackReference => Boolean(t.publication));

  const tutorId = clinic?.tutor_id;
  const screenShareTrack = tracks.find((t) => t.source === Track.Source.ScreenShare);
  const tutorCamTrack = tracks.find(
    (t) => t.source === Track.Source.Camera && t.participant.identity === tutorId
  );
  const otherCamTracks = tracks.filter(
    (t) => t.source === Track.Source.Camera && t.participant.identity !== tutorId
  );

  const handleToggleMic = async () => {
    try {
      await localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled);
    } catch {
      toast.error("Tidak dapat mengakses mikrofon");
    }
  };

  const handleToggleCam = async () => {
    try {
      await localParticipant.setCameraEnabled(!isCameraEnabled);
    } catch {
      toast.error("Tidak dapat mengakses kamera");
    }
  };

  const handleToggleScreen = async () => {
    try {
      await localParticipant.setScreenShareEnabled(!isScreenShareEnabled);
    } catch {
      toast.error("Gagal membagikan layar");
    }
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const rawText = chatInput.trim();
    if (!rawText) return;
    setChatInput("");

    let persistedId = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let persistedCreatedAt = new Date().toISOString();
    let persistedPayload: any = null;

    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/clinics/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({ clinicId, message: rawText }),
      });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.message?.id) {
        persistedId = json.message.id;
        persistedCreatedAt = json.message.created_at || persistedCreatedAt;
        persistedPayload = json.message;
      }
    } catch {
      // still allow live broadcast even if offline/unmigrated
    }

    const msg: ChatMessage = {
      id: persistedId,
      sender: profile?.full_name || "Peserta",
      text: rawText,
      time: new Date(persistedCreatedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
      }),
      isTutor,
    };

    appendUniqueChat(msg, false);

    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "chat",
        payload: msg,
      });
    }

    if (chatChannelRef.current && persistedPayload) {
      await chatChannelRef.current.send({
        type: "broadcast",
        event: "chat",
        payload: persistedPayload,
      });
    }
  };

  const broadcastState = async (next: SessionState) => {
    setSessionState(next);
    if (channelRef.current) {
      await channelRef.current.send({
        type: "broadcast",
        event: "session_state",
        payload: { state: next },
      });
    }
    const { error } = await supabase
      .from("tutor_clinics")
      .update({ online_session_state: next })
      .eq("id", clinicId);
    if (error) {
      await postClinicApi({
        action: "update_clinic",
        clinicId,
        updates: { online_session_state: next },
      });
    }
  };

  const handleEndClinicSession = async () => {
    setShowEndConfirm(false);
    await broadcastState("ended");
    const { error } = await supabase
      .from("tutor_clinics")
      .update({ status: "completed", online_session_state: "ended" })
      .eq("id", clinicId);
    if (error) {
      await postClinicApi({
        action: "update_clinic",
        clinicId,
        updates: { status: "completed", online_session_state: "ended" },
      });
    }
    toast.success("Klinik Online telah diselesaikan.");
  };

  const handleUpdatePresentation = useCallback(
    (patch: Partial<PresentationState>) => {
      setPresentation((prev) => {
        const next = { ...prev, ...patch };
        channelRef.current?.send({
          type: "broadcast",
          event: "presentation_sync",
          payload: next,
        });
        return next;
      });
    },
    []
  );

  const handleStopPresentation = useCallback(() => {
    const next: PresentationState = {
      active: false,
      mode: "canva_embed",
      title: "",
      page: 1,
      totalPages: 1,
      zoom: 1,
      lockStudentView: true,
    };
    setPresentation(next);
    channelRef.current?.send({
      type: "broadcast",
      event: "presentation_sync",
      payload: next,
    });
  }, []);

  const handleStartPresentation = useCallback((next: PresentationState) => {
    setPresentation(next);
    channelRef.current?.send({
      type: "broadcast",
      event: "presentation_sync",
      payload: next,
    });
  }, []);

  const handleLaserMove = useCallback((pt: LaserPoint) => {
    setLaserPoint(pt);
    channelRef.current?.send({
      type: "broadcast",
      event: "laser_move",
      payload: pt,
    });
  }, []);

  const handleSubmitRating = async () => {
    if (!profile?.id || selectedRating === 0) {
      toast.error("Pilih bintang terlebih dahulu");
      return;
    }
    setSubmittingRating(true);
    let saveError: any = null;

    if (clinic.student_id === profile.id) {
      let { error } = await supabase
        .from("tutor_clinics")
        .update({ rating: selectedRating })
        .eq("id", clinicId);
      if (error) {
        const apiRes = await postClinicApi({
          action: "update_clinic",
          clinicId,
          updates: { rating: selectedRating },
        });
        error = apiRes.error as any;
      }
      saveError = error;
    } else {
      const myPart = participants.find((p) => p.student_id === profile.id);
      let { error } = await supabase
        .from("tutor_clinic_participants")
        .update({ rating: selectedRating })
        .eq("clinic_id", clinicId)
        .eq("student_id", profile.id);
      if (error && myPart?.id) {
        const apiRes = await postClinicApi({
          action: "rate_participant",
          participantId: myPart.id,
          rating: selectedRating,
        });
        error = apiRes.error as any;
      }
      saveError = error;
    }

    setSubmittingRating(false);
    if (saveError) {
      toast.error("Gagal menyimpan rating: " + saveError.message);
      return;
    }

    setRatingDone(true);
    setRatingModalOpen(false);
    NtoSwal.fire({
      icon: "success",
      title: "Terima Kasih!",
      text: `Penilaian ${selectedRating}/5 bintang untuk sesi Klinik Tutor telah tersimpan.`,
    });
  };

  const isWaiting =
    sessionState === "live" && !presentation.active && !screenShareTrack && !tutorCamTrack;
  const shouldPlayLofi =
    sessionState === "paused" || sessionState === "ended" || isWaiting;

  return (
    <div className="h-screen w-screen bg-[#111318] text-white flex flex-col overflow-hidden select-none">
      <RoomAudioRenderer />

      {/* Top Header */}
      <header className="h-16 px-4 sm:px-6 bg-[#181B22] border-b border-white/10 flex items-center justify-between gap-4 shrink-0 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => router.push(backUrl)}
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 transition-colors"
            title="Keluar ke Daftar Klinik"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black uppercase tracking-wider">
                <Video className="w-3 h-3" /> Klinik Online NTO
              </span>
              {clinic?.is_public ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[10px] font-black uppercase">
                  <Globe className="w-3 h-3" /> Publik
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/10 text-slate-300 text-[10px] font-black uppercase">
                  <Lock className="w-3 h-3" /> Privat
                </span>
              )}
              {sessionState === "live" && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 text-[10px] font-black uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-400 animate-ping" /> LIVE
                </span>
              )}
              {sessionState === "paused" && (
                <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase">
                  Dijeda
                </span>
              )}
              {sessionState === "ended" && (
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase">
                  Selesai
                </span>
              )}
            </div>
            <h1 className="font-black text-sm sm:text-base truncate mt-0.5">
              {clinic?.subject} — {clinic?.topic}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <NtoLofiPlayer
            shouldPlay={shouldPlayLofi}
            label={
              sessionState === "paused"
                ? "Jeda Lo-Fi"
                : sessionState === "ended"
                ? "Closing Lo-Fi"
                : "Lobby Lo-Fi"
            }
          />
          <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-xs font-bold text-slate-200">
            <Users className="w-4 h-4 text-indigo-400" />
            {onlineUsers.length || 1} Online
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Center Zoom Stage */}
        <main className="flex-1 flex flex-col p-3 sm:p-5 min-w-0 relative">
          <div className="flex-1 rounded-3xl bg-[#0B0D11] border border-white/10 overflow-hidden relative flex items-center justify-center shadow-2xl">
            {sessionState === "paused" ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-black">
                <img
                  src="/tampilan-nto/kelas-dijeda.gif"
                  alt="Klinik Dijeda"
                  className="max-h-[70%] max-w-full object-contain rounded-2xl shadow-2xl"
                />
                <p className="mt-4 text-sm font-bold text-amber-300">
                  Tutor sedang menjeda sesi Klinik Online sebentar.
                </p>
              </div>
            ) : sessionState === "ended" ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-black">
                <img
                  src="/tampilan-nto/kelas-selesai.gif"
                  alt="Klinik Selesai"
                  className="max-h-[65%] max-w-full object-contain rounded-2xl shadow-2xl"
                />
                <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                  {!isTutor && !ratingDone && (
                    <Button
                      onClick={() => setRatingModalOpen(true)}
                      className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-black rounded-xl"
                    >
                      <Star className="w-4 h-4 mr-1.5 fill-slate-950" /> Beri Rating Klinik
                    </Button>
                  )}
                  <Button
                    onClick={() => router.push(backUrl)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
                  >
                    Kembali ke Halaman Klinik
                  </Button>
                </div>
              </div>
            ) : presentation.active ? (
              <CanvaPresentationStage
                presentation={presentation}
                isTutor={isTutor}
                laserPoint={laserPoint}
                onUpdatePresentation={handleUpdatePresentation}
                onStopPresentation={handleStopPresentation}
                onOpenChangeModal={() => setShowCanvaModal(true)}
                onLaserMove={handleLaserMove}
              />
            ) : screenShareTrack ? (
              <VideoTrack
                trackRef={screenShareTrack}
                className="w-full h-full object-contain bg-black"
              />
            ) : tutorCamTrack ? (
              <VideoTrack
                trackRef={tutorCamTrack}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-black">
                <img
                  src="/tampilan-nto/tunggu-sebentar.gif"
                  alt="Menunggu Tutor"
                  className="max-h-[68%] max-w-full object-contain rounded-2xl"
                />
                <p className="mt-4 text-sm font-semibold text-slate-300">
                  {isTutor
                    ? "Nyalakan Kamera, Bagikan Layar, atau Buka Slide Canva untuk memulai tatap muka."
                    : `Menunggu Tutor (${clinic?.tutor?.full_name || "Tutor"}) menyalakan kamera atau share screen...`}
                </p>
              </div>
            )}

            {/* Floating Participant Strip */}
            {(otherCamTracks.length > 0 || (tutorCamTrack && (screenShareTrack || presentation.active))) && (
              <div className="absolute bottom-3 right-3 flex items-center gap-2 z-20 max-w-full overflow-x-auto p-1">
                {tutorCamTrack && (screenShareTrack || presentation.active) && (
                  <div className="w-36 h-24 rounded-2xl overflow-hidden border-2 border-indigo-400 shadow-xl bg-slate-900 relative shrink-0">
                    <VideoTrack trackRef={tutorCamTrack} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold">
                      Tutor
                    </span>
                  </div>
                )}
                {otherCamTracks.map((t) => (
                  <div
                    key={t.participant.identity}
                    className="w-32 h-22 rounded-2xl overflow-hidden border border-white/20 shadow-xl bg-slate-900 relative shrink-0"
                  >
                    <VideoTrack trackRef={t} className="w-full h-full object-cover" />
                    <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-bold truncate max-w-[90%]">
                      {t.participant.name || "Siswa"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>

        {/* Right Side Drawer (Chat / Participants) */}
        {activePanel && (
          <aside className="w-80 sm:w-96 bg-[#181B22] border-l border-white/10 flex flex-col shrink-0 z-20">
            <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-black text-sm flex items-center gap-2">
                {activePanel === "chat" ? (
                  <>
                    <MessageSquare className="w-4 h-4 text-indigo-400" /> Live Chat Klinik
                  </>
                ) : (
                  <>
                    <Users className="w-4 h-4 text-emerald-400" /> Peserta ({participants.length + (clinic?.student ? 1 : 0)})
                  </>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setActivePanel(null)}
                className="p-1.5 rounded-lg hover:bg-white/10 text-slate-400"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {activePanel === "chat" ? (
              <>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                  {messages.length === 0 ? (
                    <p className="text-center text-xs text-slate-400 mt-10">
                      Belum ada pesan. Mulai diskusi di sini!
                    </p>
                  ) : (
                    messages.map((m) => (
                      <div
                        key={m.id}
                        className="bg-white/5 border border-white/10 rounded-2xl p-3 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-indigo-300 flex items-center gap-1.5">
                            {m.sender}
                            {m.isTutor && (
                              <span className="px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] uppercase">
                                Tutor
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-500">{m.time}</span>
                        </div>
                        <p className="text-sm text-slate-100 whitespace-pre-wrap break-words">
                          {m.text}
                        </p>
                      </div>
                    ))
                  )}
                </div>
                <form
                  onSubmit={handleSendChat}
                  className="p-3 border-t border-white/10 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Tulis pesan..."
                    className="flex-1 bg-[#111318] border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                  />
                  <Button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl px-3 h-10"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </form>
              </>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {/* Tutor */}
                <div className="p-3 rounded-2xl bg-indigo-500/15 border border-indigo-400/30 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-black text-white">
                      {clinic?.tutor?.full_name || "Tutor"}
                    </p>
                    <p className="text-[11px] font-bold text-indigo-300">Tutor Pembimbing</p>
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-indigo-500 text-white">
                    HOST
                  </span>
                </div>

                {/* Requester student if any */}
                {clinic?.student && (
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-100">{clinic.student.full_name}</p>
                      <p className="text-[11px] text-slate-400">Pengaju Klinik</p>
                    </div>
                  </div>
                )}

                {/* Joined participants */}
                {participants.map((p) => (
                  <div
                    key={p.id}
                    className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-100">
                        {p.student?.full_name || "Siswa Peserta"}
                      </p>
                      <p className="text-[11px] text-emerald-400">Peserta Terdaftar</p>
                    </div>
                  </div>
                ))}

                {clinic?.help_needed && (
                  <div className="mt-4 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/20">
                    <p className="text-[10px] font-black uppercase tracking-wider text-amber-300 mb-1">
                      Topik Bantuan yang Diajukan
                    </p>
                    <p className="text-xs text-slate-200 whitespace-pre-wrap">
                      {clinic.help_needed}
                    </p>
                  </div>
                )}
              </div>
            )}
          </aside>
        )}
      </div>

      {/* Bottom Zoom-Style Controls */}
      <footer className="h-20 px-4 sm:px-6 bg-[#181B22] border-t border-white/10 flex items-center justify-between gap-2 shrink-0 z-20 overflow-x-auto">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleMic}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
              isMicrophoneEnabled
                ? "bg-white/10 hover:bg-white/20 text-white"
                : "bg-rose-600/90 hover:bg-rose-600 text-white"
            )}
          >
            {isMicrophoneEnabled ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{isMicrophoneEnabled ? "Mic On" : "Mute"}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleCam}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
              isCameraEnabled
                ? "bg-white/10 hover:bg-white/20 text-white"
                : "bg-rose-600/90 hover:bg-rose-600 text-white"
            )}
          >
            {isCameraEnabled ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
            <span className="hidden sm:inline">{isCameraEnabled ? "Cam On" : "Cam Off"}</span>
          </button>

          <button
            type="button"
            onClick={handleToggleScreen}
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
              isScreenShareEnabled
                ? "bg-emerald-600 text-white"
                : "bg-white/10 hover:bg-white/20 text-white"
            )}
          >
            <MonitorUp className="w-4 h-4" />
            <span className="hidden md:inline">
              {isScreenShareEnabled ? "Stop Share" : "Share Screen"}
            </span>
          </button>

          {isTutor && (
            <button
              type="button"
              onClick={() => setShowCanvaModal(true)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
                presentation.active
                  ? "bg-purple-600 text-white"
                  : "bg-white/10 hover:bg-white/20 text-white"
              )}
            >
              <Presentation className="w-4 h-4" />
              <span className="hidden md:inline">Slide / Canva</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActivePanel(activePanel === "chat" ? null : "chat")}
            className={cn(
              "relative flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
              activePanel === "chat"
                ? "bg-indigo-600 text-white"
                : "bg-white/10 hover:bg-white/20 text-white"
            )}
          >
            <MessageSquare className="w-4 h-4" />
            <span className="hidden sm:inline">Chat</span>
            {unreadChat > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-500 text-white text-[10px]">
                {unreadChat}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setActivePanel(activePanel === "participants" ? null : "participants")
            }
            className={cn(
              "flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black transition-all",
              activePanel === "participants"
                ? "bg-indigo-600 text-white"
                : "bg-white/10 hover:bg-white/20 text-white"
            )}
          >
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Peserta</span>
          </button>

          {isTutor && sessionState !== "ended" && (
            <>
              <button
                type="button"
                onClick={() =>
                  broadcastState(sessionState === "paused" ? "live" : "paused")
                }
                className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-black bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/30 transition-all"
              >
                {sessionState === "paused" ? (
                  <>
                    <PlayCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Lanjutkan</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="w-4 h-4" />
                    <span className="hidden sm:inline">Jeda</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowEndConfirm(true)}
                className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white shadow-lg transition-all"
              >
                <PhoneOff className="w-4 h-4" />
                <span>Akhiri Klinik</span>
              </button>
            </>
          )}

          {!isTutor && (
            <button
              type="button"
              onClick={() => router.push(backUrl)}
              className="flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-black bg-rose-600 hover:bg-rose-700 text-white transition-all"
            >
              <PhoneOff className="w-4 h-4" />
              <span>Keluar</span>
            </button>
          )}
        </div>
      </footer>

      {/* Canva Share Modal */}
      {isTutor && (
        <CanvaShareModal
          isOpen={showCanvaModal}
          onClose={() => setShowCanvaModal(false)}
          scheduleId={`clinic_${clinicId}`}
          currentPresentation={presentation}
          onStartPresentation={handleStartPresentation}
        />
      )}

      {/* End Confirm Modal (Tutor) */}
      {showEndConfirm && (
        <div className="fixed inset-0 z-[230] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#1E2028] border border-white/15 rounded-3xl p-6 max-w-md w-full space-y-4 shadow-2xl">
            <h3 className="text-lg font-black text-white">Akhiri Sesi Klinik Online?</h3>
            <p className="text-sm text-slate-300">
              Status klinik akan ditandai <strong>Selesai</strong> dan peserta akan diminta
              memberikan rating sesi.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                variant="secondary"
                onClick={() => setShowEndConfirm(false)}
                className="bg-white/10 hover:bg-white/20 text-white border-none rounded-xl font-bold"
              >
                Batal
              </Button>
              <Button
                onClick={handleEndClinicSession}
                className="bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-black"
              >
                Ya, Akhiri Sekarang
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Student Rating Overlay Modal */}
      {!isTutor && ratingModalOpen && !ratingDone && (
        <div className="fixed inset-0 z-[230] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 rounded-3xl p-7 max-w-md w-full text-center space-y-5 shadow-2xl">
            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-500 flex items-center justify-center mx-auto">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black">Klinik Tutor Selesai!</h3>
              <p className="text-sm text-slate-500 mt-1">
                Beri nilai pengalaman Klinik Online bersama{" "}
                <strong>{clinic?.tutor?.full_name || "Tutor"}</strong>.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  type="button"
                  onMouseEnter={() => setRatingHover(s)}
                  onMouseLeave={() => setRatingHover(0)}
                  onClick={() => setSelectedRating(s)}
                  className="p-1 hover:scale-110 transition-transform"
                >
                  <Star
                    className={cn(
                      "w-10 h-10",
                      s <= (ratingHover || selectedRating)
                        ? "fill-amber-400 text-amber-400"
                        : "text-slate-300"
                    )}
                  />
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={() => setRatingModalOpen(false)}
                className="flex-1 rounded-xl font-bold text-slate-500"
              >
                Nanti Saja
              </Button>
              <Button
                loading={submittingRating}
                disabled={selectedRating === 0}
                onClick={handleSubmitRating}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black"
              >
                <CheckCircle2 className="w-4 h-4 mr-1.5" /> Kirim Rating
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ClinicOnlineRoom({ clinicId, role, backUrl }: ClinicOnlineRoomProps) {
  const { user, profile } = useAuth();
  const router = useRouter();
  const supabase = createClient();

  const [clinic, setClinic] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [token, setToken] = useState("");
  const [wsUrl, setWsUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState<string | null>(null);

  useEffect(() => {
    if (!clinicId || !user || !profile?.id) return;
    let active = true;

    const init = async () => {
      setLoading(true);
      const { data: sessionData } = await supabase.auth.getSession();
      const authHeaders: Record<string, string> = sessionData?.session?.access_token
        ? { Authorization: `Bearer ${sessionData.session.access_token}` }
        : {};

      let clinicData: any = null;
      let partList: any[] = [];

      // Attempt 1: Load via /api/clinics (resilient against un-migrated RLS recursion)
      try {
        const apiRes = await fetch(`/api/clinics?id=${encodeURIComponent(clinicId)}`, {
          headers: authHeaders,
        });
        if (apiRes.ok) {
          const json = await apiRes.json();
          clinicData = json.clinic || null;
          partList = Array.isArray(json.participants) ? json.participants : [];
        }
      } catch {
        // fallback below
      }

      // Attempt 2: Direct Supabase fallback
      if (!clinicData) {
        const { data: fbClinic } = await supabase
          .from("tutor_clinics")
          .select(
            "*, tutor:tutor_id(id, full_name, avatar_url), student:student_id(id, full_name, avatar_url), branch:branch_id(name)"
          )
          .eq("id", clinicId)
          .maybeSingle();

        clinicData = fbClinic || null;

        try {
          const { data: parts } = await supabase
            .from("tutor_clinic_participants")
            .select(
              "id, clinic_id, student_id, rating, created_at, student:student_id(id, full_name, avatar_url)"
            )
            .eq("clinic_id", clinicId);
          if (parts) partList = parts;
        } catch {
          // table may not exist yet
        }
      }

      if (!active) return;

      if (!clinicData) {
        setAccessError("Sesi Klinik Tutor tidak ditemukan.");
        setLoading(false);
        return;
      }

      if (!clinicData.is_online) {
        setAccessError("Sesi Klinik Tutor ini bertipe Offline (Tatap Muka di Cabang).");
        setLoading(false);
        return;
      }

      const isAuthorizedTutor = role === "tutor" && clinicData.tutor_id === profile.id;
      const isAuthorizedStudent =
        role === "student" &&
        (clinicData.student_id === profile.id ||
          clinicData.is_public === true ||
          partList.some((p) => p.student_id === profile.id));

      if (!isAuthorizedTutor && !isAuthorizedStudent) {
        setAccessError("Anda tidak memiliki akses ke ruang Klinik Online ini.");
        setLoading(false);
        return;
      }

      // Auto-approve if the assigned tutor enters a pending online clinic directly
      if (isAuthorizedTutor && clinicData.status === "pending") {
        await fetch("/api/clinics", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...authHeaders },
          body: JSON.stringify({
            action: "update_clinic",
            clinicId,
            updates: { status: "approved" },
          }),
        }).catch(() => {});
        clinicData = { ...clinicData, status: "approved" };
      }

      setClinic(clinicData);
      setParticipants(partList);

      try {
        const res = await fetch("/api/livekit/token", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            roomName: `clinic_${clinicId}`,
            participantName: profile.full_name || "Peserta",
            participantId: user.id,
            isTutor: role === "tutor",
          }),
        });
        const data = await res.json();
        if (!active) return;
        if (data.token && data.wsUrl) {
          setToken(data.token);
          setWsUrl(data.wsUrl);
        } else {
          setAccessError(data.error || "Gagal menghubungkan ke server LiveKit");
        }
      } catch {
        if (active) setAccessError("Gagal menghubungi server teleconference.");
      }

      if (active) setLoading(false);
    };

    init();
    return () => {
      active = false;
    };
  }, [clinicId, user, profile?.id, profile?.full_name, role, supabase]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#111318]">
        <CenterLoader size="lg" />
      </div>
    );
  }

  if (accessError || !token || !wsUrl) {
    return (
      <div className="min-h-screen bg-[#111318] text-white flex flex-col items-center justify-center p-6 text-center space-y-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-black">Tidak Dapat Masuk Ruang Klinik Online</h2>
        <p className="text-sm text-slate-400 max-w-md">{accessError || "Koneksi belum siap."}</p>
        <Button
          onClick={() => router.push(backUrl)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
        >
          Kembali ke Halaman Klinik
        </Button>
      </div>
    );
  }

  return (
    <LiveKitRoom token={token} serverUrl={wsUrl} connect={true}>
      <ClinicOnlineStageInner
        clinic={clinic}
        participants={participants}
        clinicId={clinicId}
        role={role}
        backUrl={backUrl}
      />
    </LiveKitRoom>
  );
}
