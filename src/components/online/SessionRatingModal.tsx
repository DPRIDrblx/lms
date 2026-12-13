"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Star, Send, CheckCircle2, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { cn } from "@/lib/utils";

const FEEDBACK_TAGS_GOOD = [
  "Tutor sangat interaktif",
  "Penjelasan mudah dipahami",
  "Suasana kelas asyik",
  "Materi sangat jelas",
  "Tutor ramah & sabar",
  "Tulisan di papan rapi",
];

const FEEDBACK_TAGS_BAD = [
  "Terlalu cepat menjelaskan",
  "Suara tutor kurang jelas",
  "Tulisan di papan kurang rapi",
  "Materi terlalu sulit",
  "Kelas kurang interaktif",
  "Kondisi kelas berisik",
];

interface SessionRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  scheduleId: string;
  scheduleTitle: string;
  tutorName?: string;
  studentId: string;
  onFinished?: () => void;
}

export function SessionRatingModal({
  isOpen,
  onClose,
  scheduleId,
  scheduleTitle,
  tutorName,
  studentId,
  onFinished,
}: SessionRatingModalProps) {
  const supabase = createClient();
  const [attendance, setAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [ratingHover, setRatingHover] = useState(0);
  const [selectedRating, setSelectedRating] = useState(0);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen || !scheduleId || !studentId) return;

    let cancelled = false;
    const fetchAttendance = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("center_schedule_attendances")
        .select("*")
        .eq("schedule_id", scheduleId)
        .eq("student_id", studentId)
        .maybeSingle();

      if (!cancelled) {
        if (data) {
          setAttendance(data);
          if (data.rating) setSelectedRating(data.rating);
          if (data.feedback_tags) setSelectedTags(data.feedback_tags);
          if (data.feedback_text) setFeedbackText(data.feedback_text);
        }
        setLoading(false);
      }
    };

    fetchAttendance();
    return () => {
      cancelled = true;
    };
  }, [isOpen, scheduleId, studentId, supabase]);

  if (!isOpen) return null;

  const handleToggleTag = (tag: string) => {
    if (attendance?.rating) return;
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleSubmit = async () => {
    if (selectedRating === 0) {
      toast.error("Pilih bintang terlebih dahulu");
      return;
    }

    setIsSubmitting(true);
    let resultData: any = null;
    let submitError: any = null;

    if (attendance?.id) {
      const { data, error } = await supabase
        .from("center_schedule_attendances")
        .update({
          rating: selectedRating,
          feedback_tags: selectedTags,
          feedback_text: feedbackText,
        })
        .eq("id", attendance.id)
        .select()
        .single();
      resultData = data;
      submitError = error;
    } else {
      const { data, error } = await supabase
        .from("center_schedule_attendances")
        .upsert(
          {
            schedule_id: scheduleId,
            student_id: studentId,
            status: "hadir",
            rating: selectedRating,
            feedback_tags: selectedTags,
            feedback_text: feedbackText,
          },
          { onConflict: "schedule_id,student_id" }
        )
        .select()
        .single();
      resultData = data;
      submitError = error;
    }

    setIsSubmitting(false);

    if (submitError) {
      toast.error(submitError.message || "Gagal mengirim penilaian");
    } else {
      toast.success("Terima kasih atas penilaianmu! 🌟");
      setAttendance(resultData);
    }
  };

  const tagsList = selectedRating >= 4 ? FEEDBACK_TAGS_GOOD : FEEDBACK_TAGS_BAD;

  return (
    <div className="fixed inset-0 z-[350] flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md">
      <div className="bg-white text-slate-900 rounded-3xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto animate-in fade-in zoom-in-95 duration-200 border border-slate-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 p-6 text-white relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition-colors"
            title="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
          <span className="inline-block text-[11px] font-black uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full mb-2">
            Sesi Kelas Selesai
          </span>
          <h3 className="text-xl sm:text-2xl font-black leading-tight">
            Beri Nilai Sesi Ini
          </h3>
          <p className="text-blue-100 text-xs sm:text-sm font-medium mt-1">
            {scheduleTitle} {tutorName ? `• Tutor ${tutorName}` : ""}
          </p>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="text-sm text-slate-500 font-medium">Memuat status penilaian...</p>
            </div>
          ) : attendance?.rating ? (
            <div className="text-center space-y-5 py-4">
              <div className="flex justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={cn(
                      "w-11 h-11",
                      star <= attendance.rating
                        ? "fill-yellow-400 text-yellow-400 drop-shadow-sm"
                        : "fill-slate-100 text-slate-200"
                    )}
                  />
                ))}
              </div>

              {attendance.feedback_tags?.length > 0 && (
                <div className="flex flex-wrap justify-center gap-2">
                  {attendance.feedback_tags.map((tag: string, i: number) => (
                    <span
                      key={i}
                      className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-bold border border-blue-200"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {attendance.feedback_text && (
                <p className="text-slate-600 italic text-sm bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  &ldquo;{attendance.feedback_text}&rdquo;
                </p>
              )}

              <div className="flex items-center justify-center gap-2 text-emerald-600 font-bold text-base">
                <CheckCircle2 className="w-5 h-5" />
                Terima kasih atas penilaianmu!
              </div>

              <div className="flex flex-col sm:flex-row gap-2 pt-2">
                {onFinished && (
                  <Button
                    onClick={onFinished}
                    className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl"
                  >
                    Kembali ke Detail Kelas
                  </Button>
                )}
                <Button
                  variant="secondary"
                  onClick={onClose}
                  className="flex-1 rounded-xl font-bold"
                >
                  Tutup
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3">
                  Pilih Bintang
                </p>
                <div className="flex justify-center gap-2 sm:gap-3">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const isFilled = star <= (ratingHover || selectedRating);
                    return (
                      <button
                        key={star}
                        type="button"
                        className="p-1.5 transition-transform hover:scale-110"
                        onMouseEnter={() => setRatingHover(star)}
                        onMouseLeave={() => setRatingHover(0)}
                        onClick={() => {
                          setSelectedRating(star);
                          setSelectedTags([]);
                        }}
                      >
                        <Star
                          className={cn(
                            "w-11 h-11 sm:w-12 sm:h-12 transition-colors",
                            isFilled
                              ? "fill-yellow-400 text-yellow-400 drop-shadow-md"
                              : "fill-slate-50 text-slate-200 hover:text-slate-300"
                          )}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {selectedRating > 0 && (
                <div className="space-y-5 animate-in fade-in slide-in-from-bottom-4 duration-300">
                  <div className="bg-blue-50/70 rounded-2xl p-4 border border-blue-100">
                    <p className="font-bold text-blue-950 text-sm text-center mb-3">
                      {selectedRating >= 4
                        ? "Apa yang paling kamu suka dari sesi ini?"
                        : "Apa yang perlu kami tingkatkan?"}
                    </p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {tagsList.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleToggleTag(tag)}
                          className={cn(
                            "px-3 py-1.5 rounded-xl text-xs font-bold transition-all border",
                            selectedTags.includes(tag)
                              ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                              : "bg-white text-slate-600 border-slate-200 hover:border-blue-300"
                          )}
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="font-bold text-slate-700 block mb-1.5 text-sm">
                      Pesan tambahan (Opsional)
                    </label>
                    <textarea
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Tulis kesan, saran, atau ucapan terima kasihmu di sini..."
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-3.5 min-h-[100px] outline-none focus:border-blue-500 focus:bg-white transition-colors resize-none text-sm text-slate-800"
                    />
                  </div>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={onClose}
                      className="rounded-xl font-bold"
                    >
                      Nanti Saja
                    </Button>
                    <Button
                      type="button"
                      onClick={handleSubmit}
                      disabled={isSubmitting}
                      className="flex-1 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold"
                    >
                      {isSubmitting ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 mr-2" />
                      )}
                      Kirim Penilaian
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
