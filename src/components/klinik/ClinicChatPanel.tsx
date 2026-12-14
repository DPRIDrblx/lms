"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import { Send, Loader2, MessageSquare, AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

export interface PersistentClinicMessage {
  id: string;
  clinic_id: string;
  sender_id: string;
  sender_role: string;
  message: string;
  created_at: string;
  sender?: {
    id: string;
    full_name: string | null;
    avatar_url?: string | null;
    role?: string | null;
  } | null;
}

interface ClinicChatPanelProps {
  clinicId: string;
  currentUserId: string;
  currentUserName: string;
  canSend?: boolean;
  className?: string;
}

export function ClinicChatPanel({
  clinicId,
  currentUserId,
  currentUserName,
  canSend = true,
  className,
}: ClinicChatPanelProps) {
  const supabase = createClient();
  const [messages, setMessages] = useState<PersistentClinicMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState("");
  const [needsMigration, setNeedsMigration] = useState(false);

  const channelRef = useRef<any>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const getAuthHeaders = useCallback(async (): Promise<Record<string, string>> => {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [supabase]);

  const appendUniqueMessage = useCallback((msg: PersistentClinicMessage) => {
    if (!msg?.id) return;
    setMessages((prev) => {
      if (prev.some((m) => m.id === msg.id)) return prev;
      return [...prev, msg];
    });
  }, []);

  const fetchHistory = useCallback(async () => {
    if (!clinicId) return;
    setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(
        `/api/clinics/messages?clinicId=${encodeURIComponent(clinicId)}`,
        { headers }
      );
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setMessages(Array.isArray(data.messages) ? data.messages : []);
        setNeedsMigration(Boolean(data.needsMigration));
      }
    } catch {
      // ignore network blip
    } finally {
      setLoading(false);
    }
  }, [clinicId, getAuthHeaders]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  // Auto scroll when messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  // Realtime subscription (Broadcast + Postgres Changes)
  useEffect(() => {
    if (!clinicId) return;
    const channel = supabase.channel(`clinic_chat_${clinicId}`);
    channelRef.current = channel;

    channel
      .on(
        "broadcast",
        { event: "chat" },
        ({ payload }: { payload: PersistentClinicMessage }) => {
          if (payload?.id) appendUniqueMessage(payload);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "tutor_clinic_messages",
          filter: `clinic_id=eq.${clinicId}`,
        },
        async (payload: any) => {
          const row = payload?.new;
          if (!row?.id) return;
          // Enrich sender name if not already in list
          let senderObj: PersistentClinicMessage["sender"] = null;
          if (row.sender_id) {
            const { data: prof } = await supabase
              .from("profiles")
              .select("id, full_name, avatar_url, role")
              .eq("id", row.sender_id)
              .maybeSingle();
            senderObj = prof || null;
          }
          appendUniqueMessage({ ...row, sender: senderObj });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [clinicId, supabase, appendUniqueMessage]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !canSend || sending) return;

    setSending(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch("/api/clinics/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...headers,
        },
        body: JSON.stringify({ clinicId, message: text }),
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (json.needsMigration) {
          setNeedsMigration(true);
        }
        toast.error(json.error || "Gagal mengirim pesan");
        setSending(false);
        return;
      }

      const savedMsg: PersistentClinicMessage = json.message || {
        id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        clinic_id: clinicId,
        sender_id: currentUserId,
        sender_role: "student",
        message: text,
        created_at: new Date().toISOString(),
        sender: { id: currentUserId, full_name: currentUserName },
      };

      appendUniqueMessage(savedMsg);
      setDraft("");

      await channelRef.current?.send({
        type: "broadcast",
        event: "chat",
        payload: savedMsg,
      });
    } catch {
      toast.error("Gagal menghubungi server chat");
    } finally {
      setSending(false);
    }
  };

  const getRoleBadge = (senderRole: string) => {
    if (senderRole === "tutor") {
      return (
        <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700 text-[9px] font-black uppercase">
          Tutor
        </span>
      );
    }
    if (senderRole === "operator_les") {
      return (
        <span className="px-1.5 py-0.5 rounded bg-purple-100 text-purple-700 text-[9px] font-black uppercase">
          Operator
        </span>
      );
    }
    return (
      <span className="px-1.5 py-0.5 rounded bg-teal-100 text-[#0D747E] text-[9px] font-black uppercase">
        Siswa
      </span>
    );
  };

  return (
    <div
      className={cn(
        "flex flex-col bg-slate-50 border border-slate-200 rounded-2xl overflow-hidden",
        className
      )}
    >
      {/* Top Bar */}
      <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-[#108B96]" />
          <span className="text-xs font-black text-slate-800">
            Ruang Diskusi &amp; Chat Klinik
          </span>
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">
            Tersimpan Otomatis
          </span>
        </div>
        <button
          type="button"
          onClick={fetchHistory}
          className="text-slate-400 hover:text-[#108B96] p-1 rounded-lg transition-colors"
          title="Muat ulang chat"
        >
          <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin")} />
        </button>
      </div>

      {needsMigration && (
        <div className="mx-3 mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Tabel <code>tutor_clinic_messages</code> belum dimigrasi. Jalankan{" "}
            <strong>clinic-and-nto-enhancements.sql</strong> di Supabase SQL Editor agar chat
            tersimpan permanen.
          </span>
        </div>
      )}

      {/* Messages List */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-[260px] max-h-[380px] overflow-y-auto p-4 space-y-3"
      >
        {loading ? (
          <div className="flex items-center justify-center py-12 text-slate-400 gap-2 text-xs font-bold">
            <Loader2 className="w-4 h-4 animate-spin text-[#108B96]" />
            Memuat riwayat chat...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-10 space-y-1">
            <MessageSquare className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-xs font-bold text-slate-500">Belum ada percakapan di sesi ini.</p>
            <p className="text-[11px] text-slate-400">
              Mulai chat untuk berkoordinasi jadwal, soal, atau materi sebelum &amp; sesudah sesi.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const isMine = m.sender_id === currentUserId;
            const senderName = m.sender?.full_name || (isMine ? currentUserName : "Peserta");
            const formattedTime = m.created_at
              ? new Date(m.created_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";

            return (
              <div
                key={m.id}
                className={cn("flex flex-col", isMine ? "items-end" : "items-start")}
              >
                <div className="flex items-center gap-1.5 mb-1 px-1">
                  <span className="text-[11px] font-bold text-slate-700">{senderName}</span>
                  {getRoleBadge(m.sender_role)}
                  {formattedTime && (
                    <span className="text-[10px] text-slate-400">{formattedTime}</span>
                  )}
                </div>
                <div
                  className={cn(
                    "max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-medium whitespace-pre-wrap break-words shadow-xs",
                    isMine
                      ? "bg-[#108B96] text-white rounded-tr-sm"
                      : m.sender_role === "tutor"
                      ? "bg-indigo-600 text-white rounded-tl-sm"
                      : "bg-white text-slate-800 border border-slate-200 rounded-tl-sm"
                  )}
                >
                  {m.message}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Input Footer */}
      {canSend ? (
        <form
          onSubmit={handleSend}
          className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Tulis pesan ke Tutor / Siswa (tersimpan permanen)..."
            maxLength={2000}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#108B96] focus:bg-white"
          />
          <Button
            type="submit"
            disabled={!draft.trim() || sending}
            className="bg-[#108B96] hover:bg-[#0D747E] text-white rounded-xl h-10 px-4 font-black text-xs shrink-0"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <Send className="w-3.5 h-3.5 mr-1.5" /> Kirim
              </>
            )}
          </Button>
        </form>
      ) : (
        <div className="px-4 py-3 bg-slate-100 border-t border-slate-200 text-center text-xs font-semibold text-slate-500">
          Daftar ke sesi klinik publik ini terlebih dahulu untuk mengirim pesan.
        </div>
      )}
    </div>
  );
}
