"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Modal } from "@/components/ui/modal";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Clock,
  CalendarClock,
  Search,
  UserCheck,
  UserX,
  Check,
  Loader2,
  User,
} from "lucide-react";
import toast from "react-hot-toast";

export function toLocalDateInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function toLocalTimeInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const hours = String(d.getHours()).padStart(2, "0");
  const mins = String(d.getMinutes()).padStart(2, "0");
  return `${hours}:${mins}`;
}

interface RescheduleModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: any;
  onSuccess: () => void;
}

export function RescheduleModal({
  isOpen,
  onClose,
  schedule,
  onSuccess,
}: RescheduleModalProps) {
  const supabase = createClient();
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("");
  const [reason, setReason] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && schedule) {
      setNewDate(toLocalDateInput(schedule.schedule_time));
      setNewTime(toLocalTimeInput(schedule.schedule_time));
      setReason(schedule.reschedule_reason || "");
    }
  }, [isOpen, schedule]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule) return;
    if (!newDate || !newTime) {
      toast.error("Tanggal dan jam baru wajib diisi.");
      return;
    }

    const parsed = new Date(`${newDate}T${newTime}`);
    if (Number.isNaN(parsed.getTime())) {
      toast.error("Format tanggal atau jam tidak valid.");
      return;
    }

    setIsSaving(true);
    const newTimestamp = parsed.toISOString();

    const { error } = await supabase
      .from("center_schedules")
      .update({
        schedule_time: newTimestamp,
        is_rescheduled: true,
        rescheduled_from: schedule.rescheduled_from || schedule.schedule_time,
        reschedule_reason: reason.trim() || null,
      })
      .eq("id", schedule.id);

    if (error) {
      const msg = (error.message || "").toLowerCase();
      const code = (error as any).code || "";
      if (code === "42703" || code === "PGRST204" || msg.includes("column")) {
        const { error: fallbackError } = await supabase
          .from("center_schedules")
          .update({ schedule_time: newTimestamp })
          .eq("id", schedule.id);

        setIsSaving(false);
        if (fallbackError) {
          toast.error(fallbackError.message || "Gagal melakukan reschedule.");
          return;
        }
      } else {
        setIsSaving(false);
        toast.error(error.message || "Gagal melakukan reschedule.");
        return;
      }
    } else {
      setIsSaving(false);
    }

    toast.success("Jadwal sesi berhasil di-reschedule!");
    onSuccess();
    onClose();
  };

  if (!schedule) return null;

  const oldDateObj = new Date(schedule.schedule_time);

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Reschedule Jadwal Sesi" size="md">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
            <CalendarClock className="w-4 h-4 shrink-0" />
            <span className="line-clamp-1">{schedule.title}</span>
          </div>
          <div className="text-xs text-amber-700 font-medium flex flex-wrap gap-3">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              Jadwal saat ini:{" "}
              {oldDateObj.toLocaleDateString("id-ID", {
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" />
              {oldDateObj.toLocaleTimeString("id-ID", {
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              WIB
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Tanggal Baru <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-800"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-1.5">
              Jam Mulai Baru <span className="text-red-500">*</span>
            </label>
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium text-slate-800"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-bold text-slate-700 mb-1.5">
            Alasan Reschedule (Opsional)
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Contoh: Penyesuaian jadwal ujian sekolah / kendala teknis tutor..."
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none h-24 text-sm text-slate-800"
          />
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isSaving}
            className="bg-amber-500 hover:bg-amber-600 text-white font-bold"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
              </>
            ) : (
              "Simpan Reschedule"
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

interface TutorItem {
  id: string;
  full_name: string;
  avatar_url?: string;
}

interface TransferTutorModalProps {
  isOpen: boolean;
  onClose: () => void;
  schedule: any;
  tutors: TutorItem[];
  canUnassign?: boolean;
  onSuccess: (newTutorId: string | null) => void;
}

export function TransferTutorModal({
  isOpen,
  onClose,
  schedule,
  tutors,
  canUnassign = false,
  onSuccess,
}: TransferTutorModalProps) {
  const supabase = createClient();
  const [search, setSearch] = useState("");
  const [selectedTutorId, setSelectedTutorId] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (isOpen && schedule) {
      setSelectedTutorId(schedule.tutor_id || "");
      setSearch("");
    }
  }, [isOpen, schedule]);

  const filteredTutors = tutors.filter((t) =>
    (t.full_name || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schedule) return;

    if (!canUnassign && !selectedTutorId) {
      toast.error("Silakan pilih tutor tujuan.");
      return;
    }

    setIsSaving(true);
    const nextTutorId = selectedTutorId || null;

    const { error } = await supabase
      .from("center_schedules")
      .update({ tutor_id: nextTutorId })
      .eq("id", schedule.id);

    setIsSaving(false);

    if (error) {
      toast.error(error.message || "Gagal memindahkan tutor.");
      return;
    }

    toast.success(
      nextTutorId
        ? "Tutor sesi berhasil dipindahkan!"
        : "Tutor dikosongkan, jadwal kini terbuka untuk klaim."
    );
    onSuccess(nextTutorId);
    onClose();
  };

  if (!schedule) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Pindah Tutor Sesi Kelas" size="md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100 space-y-1">
          <p className="text-sm font-bold text-indigo-950 line-clamp-1">{schedule.title}</p>
          <p className="text-xs text-indigo-700 font-medium">
            Tutor saat ini:{" "}
            <span className="font-bold">
              {schedule.tutor?.full_name || "Belum ada tutor"}
            </span>
          </p>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama tutor..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          />
        </div>

        <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
          {canUnassign && (
            <button
              type="button"
              onClick={() => setSelectedTutorId("")}
              className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-left transition-all ${
                selectedTutorId === ""
                  ? "border-amber-500 bg-amber-50 text-amber-900"
                  : "border-slate-200 hover:border-slate-300 bg-white text-slate-700"
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <UserX className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-sm font-bold">Kosongkan Tutor (Buka untuk Klaim)</p>
                  <p className="text-xs opacity-75">Jadwal akan masuk daftar Jadwal Tersedia</p>
                </div>
              </div>
              {selectedTutorId === "" && <Check className="w-4 h-4 text-amber-600 shrink-0" />}
            </button>
          )}

          {filteredTutors.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              Tutor tidak ditemukan.
            </div>
          ) : (
            filteredTutors.map((t) => {
              const isSelected = selectedTutorId === t.id;
              const isCurrent = schedule.tutor_id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTutorId(t.id)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl border-2 text-left transition-all ${
                    isSelected
                      ? "border-indigo-600 bg-indigo-50 text-indigo-950"
                      : "border-slate-200 hover:border-indigo-200 bg-white text-slate-800"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {t.avatar_url ? (
                      <img
                        src={t.avatar_url}
                        alt={t.full_name}
                        className="w-9 h-9 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm shrink-0">
                        {t.full_name ? t.full_name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold truncate">{t.full_name}</p>
                      {isCurrent && (
                        <span className="text-[11px] font-semibold text-emerald-600">
                          Tutor saat ini
                        </span>
                      )}
                    </div>
                  </div>
                  {isSelected && <Check className="w-4 h-4 text-indigo-600 shrink-0" />}
                </button>
              );
            })
          )}
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button type="button" variant="secondary" onClick={onClose} disabled={isSaving}>
            Batal
          </Button>
          <Button
            type="submit"
            disabled={isSaving || (!canUnassign && !selectedTutorId)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Memindahkan...
              </>
            ) : (
              <>
                <UserCheck className="w-4 h-4 mr-2" /> Simpan Pemindahan
              </>
            )}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
