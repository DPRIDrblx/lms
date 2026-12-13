"use client";

import { useEffect, useState, useCallback } from "react";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { MathRenderer } from "@/components/ui/math-renderer";
import { awardCbtStars } from "@/app/actions/cbt";
import { NtoSwal } from "@/lib/nto-swal";
import toast from "react-hot-toast";
import {
  X,
  Minimize2,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Star,
  Sparkles,
  Loader2,
  ExternalLink,
  Brain,
  Radio,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface InRoomActivityModalProps {
  pkg: any | null;
  scheduleId: string;
  studentId: string;
  onClose: () => void;
  onSubmitted?: () => void;
}

export function InRoomActivityModal({
  pkg,
  scheduleId,
  studentId,
  onClose,
  onSubmitted,
}: InRoomActivityModalProps) {
  const supabase = createClient();
  const [isMinimized, setIsMinimized] = useState(false);
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [submissionData, setSubmissionData] = useState<any>(null);

  const isCbt =
    !pkg?.activity_type ||
    ["cbt", "assignment", "material", "form"].includes(pkg.activity_type);
  const isPdf = pkg?.activity_type === "pdf";

  const ensureMediaStarAwarded = useCallback(async () => {
    if (!pkg || !studentId || isCbt) return;
    try {
      const { data: existingSub } = await supabase
        .from("session_cbt_submissions")
        .select("id")
        .eq("package_id", pkg.id)
        .eq("student_id", studentId)
        .maybeSingle();

      if (!existingSub) {
        await supabase.from("session_cbt_submissions").insert({
          package_id: pkg.id,
          student_id: studentId,
          score: 100,
          stars_earned: 2,
        });
        await awardCbtStars(studentId, scheduleId, 2);
        toast.success("Mendapat +2 Bintang dari membuka aktivitas! 🌟");
        onSubmitted?.();
      }
    } catch {
      // ignore non-critical errors
    }
  }, [pkg, studentId, isCbt, scheduleId, supabase, onSubmitted]);

  useEffect(() => {
    if (!pkg || !studentId) return;
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setIsMinimized(false);
      setCurrentIndex(0);

      if (!isCbt) {
        await ensureMediaStarAwarded();
        if (!cancelled) setLoading(false);
        return;
      }

      const [{ data: existingSub }, { data: qData }] = await Promise.all([
        supabase
          .from("session_cbt_submissions")
          .select("*")
          .eq("package_id", pkg.id)
          .eq("student_id", studentId)
          .maybeSingle(),
        supabase
          .from("session_cbt_questions")
          .select("*")
          .eq("package_id", pkg.id)
          .order("order_index", { ascending: true }),
      ]);

      if (cancelled) return;

      if (existingSub) {
        setHasSubmitted(true);
        setSubmissionData(existingSub);
        if (existingSub.answers) setAnswers(existingSub.answers);
      } else {
        setHasSubmitted(false);
        setSubmissionData(null);
        setAnswers({});
      }

      if (qData) setQuestions(qData);
      setLoading(false);
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [pkg, studentId, isCbt, supabase, ensureMediaStarAwarded]);

  if (!pkg) return null;

  const toggleOption = (qId: string, optText: string, type: string) => {
    if (hasSubmitted) return;
    setAnswers((prev) => {
      const current = prev[qId] || [];
      if (type === "complex_mcq" || type === "Pilihan Ganda Kompleks") {
        if (current.includes(optText)) {
          return { ...prev, [qId]: current.filter((o) => o !== optText) };
        }
        return { ...prev, [qId]: [...current, optText] };
      }
      return { ...prev, [qId]: [optText] };
    });
  };

  const calculateScoreAndStars = () => {
    if (questions.length === 0) return { score: 100, starsEarned: 2 };
    let totalScore = 0;
    let starsEarned = 0;

    questions.forEach((q) => {
      const userAns = answers[q.id] || [];
      const correctOpts = (q.options || [])
        .filter((o: any) => o.is_correct)
        .map((o: any) => o.text);

      const isCorrect =
        JSON.stringify([...userAns].sort()) ===
        JSON.stringify([...correctOpts].sort());

      if (isCorrect) {
        totalScore += 100 / questions.length;
        const diff = (q.difficulty || "").toLowerCase();
        if (
          q.question_type === "Pilihan Ganda Kompleks" ||
          q.question_type === "complex_mcq"
        ) {
          starsEarned += 2;
        } else if (diff === "mudah" || q.question_type === "Cek Konsep") {
          starsEarned += 2;
        } else if (diff === "sedang" || q.question_type === "Latihan Soal") {
          starsEarned += 3;
        } else if (diff === "sulit" || q.question_type === "HOTS") {
          starsEarned += 4;
        } else {
          starsEarned += 2;
        }
      }
    });

    return { score: Math.round(totalScore), starsEarned };
  };

  const handleSubmit = async () => {
    const confirmRes = await NtoSwal.fire({
      icon: "question",
      title: "Kumpulkan Jawaban?",
      text: "Pastikan semua soal sudah diperiksa sebelum dikirim.",
      showCancelButton: true,
      confirmButtonText: "Ya, Kumpulkan",
      cancelButtonText: "Periksa Lagi",
    });
    if (!confirmRes.isConfirmed) return;

    setSubmitting(true);
    const { score, starsEarned } = calculateScoreAndStars();

    const { data, error } = await supabase
      .from("session_cbt_submissions")
      .insert({
        package_id: pkg.id,
        student_id: studentId,
        answers,
        score,
        stars_earned: starsEarned,
      })
      .select()
      .single();

    if (error) {
      setSubmitting(false);
      await NtoSwal.fire({
        icon: "error",
        title: "Gagal Mengumpulkan",
        text: error.message,
      });
      return;
    }

    if (starsEarned > 0) {
      await awardCbtStars(studentId, scheduleId, starsEarned);
    }

    setHasSubmitted(true);
    setSubmissionData(data);
    setSubmitting(false);
    onSubmitted?.();

    await NtoSwal.fire({
      icon: "success",
      title: "Jawaban Terkirim!",
      html: `<p class="text-sm text-slate-200">Skor kamu: <strong class="text-white">${score}</strong> • Mendapat <strong class="text-amber-400">+${starsEarned} Bintang</strong> 🌟</p>`,
      confirmButtonText: "Lihat Ringkasan",
    });
  };

  // Minimized floating bar so student can inspect Tutor stage without losing progress
  if (isMinimized) {
    return (
      <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[260] bg-[#1B1D22]/95 border border-blue-500/40 text-white px-4 py-2.5 rounded-full shadow-2xl backdrop-blur-md flex items-center gap-3 max-w-[92vw]">
        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
        <button
          type="button"
          onClick={() => setIsMinimized(false)}
          className="text-xs font-bold truncate max-w-[220px] sm:max-w-xs hover:text-blue-300 transition-colors flex items-center gap-1.5"
        >
          <Maximize2 className="w-3.5 h-3.5 text-blue-400 shrink-0" />
          <span className="truncate">Lanjutkan: {pkg.title}</span>
        </button>
        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-full hover:bg-white/15 text-slate-400 hover:text-white transition-colors shrink-0"
          title="Tutup Aktivitas"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  }

  const currentQ = questions[currentIndex];
  const isFirstQ = currentIndex === 0;
  const isLastQ = currentIndex === questions.length - 1;
  const externalUrl = isPdf ? pkg.file_url : pkg.link_url;

  return (
    <div className="fixed inset-2 sm:inset-5 md:inset-8 z-[260] bg-white text-slate-900 rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
      {/* Top Bar */}
      <div className="h-14 px-4 sm:px-6 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
            <Brain className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="font-black text-sm sm:text-base text-slate-900 truncate">
              {pkg.title}
            </h3>
            <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1">
              <Radio className="w-3 h-3 animate-pulse" />
              Audio & Kelas Online Tetap Aktif
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isCbt && externalUrl && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={() => window.open(externalUrl, "_blank")}
              className="text-xs font-bold rounded-xl hidden sm:inline-flex"
            >
              Buka di Tab Baru <ExternalLink className="w-3.5 h-3.5 ml-1" />
            </Button>
          )}
          <button
            type="button"
            onClick={() => setIsMinimized(true)}
            className="px-2.5 py-1.5 rounded-xl bg-slate-200/80 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors"
            title="Perkecil untuk melihat layar kelas"
          >
            <Minimize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Perkecil</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-200/80 hover:bg-red-100 hover:text-red-600 text-slate-700 flex items-center justify-center transition-colors"
            title="Tutup Aktivitas"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Body */}
      {loading ? (
        <div className="flex-1 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm font-semibold text-slate-500">Memuat aktivitas...</p>
        </div>
      ) : !isCbt ? (
        /* PDF or Link Embedded Viewer */
        <div className="flex-1 flex flex-col min-h-0 bg-slate-100">
          {!isPdf && externalUrl && (
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2 text-xs text-amber-800">
              <span>Jika halaman eksternal tidak tampil di dalam bingkai, klik tombol di kanan.</span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => window.open(externalUrl, "_blank")}
                className="h-7 text-xs font-bold shrink-0"
              >
                Buka Tab Baru <ExternalLink className="w-3 h-3 ml-1" />
              </Button>
            </div>
          )}
          {externalUrl ? (
            <iframe
              src={externalUrl}
              title={pkg.title}
              className="flex-1 w-full h-full border-0 bg-white"
            />
          ) : (
            <div className="flex-1 flex items-center justify-center text-slate-500 text-sm">
              Tautan materi tidak tersedia.
            </div>
          )}
        </div>
      ) : questions.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
          <Brain className="w-12 h-12 text-slate-300 mb-3" />
          <p className="font-bold text-slate-700">Belum ada soal di paket aktivitas ini.</p>
          <Button onClick={onClose} className="mt-4 rounded-xl">
            Kembali ke Kelas Online
          </Button>
        </div>
      ) : hasSubmitted ? (
        /* Score Summary View */
        <div className="flex-1 overflow-y-auto p-6 sm:p-10 flex items-center justify-center bg-slate-50">
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-lg max-w-lg w-full text-center space-y-6">
            <div className="w-20 h-20 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-emerald-200">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
                Aktivitas Selesai!
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Jawaban kamu sudah tersimpan. Kamu tetap terhubung di kelas online.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
                <p className="text-xs font-black uppercase text-indigo-500">Skor Akhir</p>
                <p className="text-4xl font-black text-indigo-700 mt-1">
                  {submissionData?.score ?? 0}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-100">
                <p className="text-xs font-black uppercase text-amber-500">Bintang</p>
                <p className="text-4xl font-black text-amber-500 mt-1 flex items-center justify-center gap-1">
                  +{submissionData?.stars_earned ?? 0}
                  <Star className="w-6 h-6 fill-amber-400" />
                </p>
              </div>
            </div>

            <Button
              onClick={onClose}
              className="w-full h-12 rounded-2xl bg-slate-900 hover:bg-indigo-600 text-white font-bold"
            >
              Kembali ke Layar Kelas Online
            </Button>
          </div>
        </div>
      ) : (
        /* Interactive CBT Question Stepper */
        <div className="flex-1 flex flex-col min-h-0 bg-slate-50/70">
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-slate-200 shrink-0">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-blue-500 transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
            <div className="max-w-3xl mx-auto space-y-5">
              {/* Quick Question Map */}
              <div className="flex flex-wrap items-center gap-1.5 pb-2 border-b border-slate-200">
                {questions.map((q, i) => {
                  const answered = answers[q.id] && answers[q.id].length > 0;
                  const active = i === currentIndex;
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(i)}
                      className={cn(
                        "w-8 h-8 rounded-lg text-xs font-black transition-all border",
                        active
                          ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                          : answered
                          ? "bg-indigo-100 text-indigo-700 border-indigo-200"
                          : "bg-white text-slate-500 border-slate-200 hover:border-indigo-300"
                      )}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              <div className="bg-white rounded-3xl border border-slate-200 p-5 sm:p-8 shadow-sm space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="bg-indigo-600 text-white px-3 py-1 rounded-full text-xs font-black">
                      Soal {currentIndex + 1} / {questions.length}
                    </span>
                    {currentQ.difficulty && (
                      <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                        {currentQ.difficulty}
                      </span>
                    )}
                  </div>
                </div>

                <div className="text-lg sm:text-xl font-bold text-slate-800 leading-relaxed whitespace-pre-wrap">
                  <MathRenderer htmlContent={currentQ.question_text} />
                </div>

                <div className="space-y-3">
                  {currentQ.question_type === "essay" ? (
                    <textarea
                      value={answers[currentQ.id]?.[0] || ""}
                      onChange={(e) =>
                        toggleOption(currentQ.id, e.target.value, "essay")
                      }
                      className="w-full border-2 border-slate-200 rounded-2xl p-4 min-h-[150px] text-sm bg-slate-50 focus:bg-white outline-none focus:border-indigo-500"
                      placeholder="Ketik jawaban kamu di sini..."
                    />
                  ) : currentQ.question_type === "material_text" ? (
                    <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-sm text-slate-600 italic">
                      Silakan baca materi di atas dengan saksama, lalu lanjut ke langkah berikutnya.
                    </div>
                  ) : (
                    currentQ.options?.map((opt: any, i: number) => {
                      const isSelected = (answers[currentQ.id] || []).includes(opt.text);
                      return (
                        <button
                          key={i}
                          type="button"
                          onClick={() =>
                            toggleOption(currentQ.id, opt.text, currentQ.question_type)
                          }
                          className={cn(
                            "w-full text-left p-4 rounded-2xl border-2 transition-all flex items-start gap-3",
                            isSelected
                              ? "border-indigo-500 bg-indigo-50 shadow-sm"
                              : "border-slate-200 bg-white hover:border-indigo-300"
                          )}
                        >
                          <span
                            className={cn(
                              "w-8 h-8 rounded-full shrink-0 flex items-center justify-center font-black text-xs",
                              isSelected
                                ? "bg-indigo-600 text-white"
                                : "bg-slate-100 text-slate-500"
                            )}
                          >
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span
                            className={cn(
                              "text-sm sm:text-base pt-1 flex-1",
                              isSelected ? "text-indigo-950 font-bold" : "text-slate-700 font-medium"
                            )}
                          >
                            <MathRenderer htmlContent={opt.text} inline />
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Stepper Controls */}
          <div className="h-16 px-4 sm:px-6 border-t border-slate-200 bg-white flex items-center justify-between shrink-0">
            <Button
              type="button"
              variant="secondary"
              disabled={isFirstQ}
              onClick={() => setCurrentIndex((prev) => prev - 1)}
              className="rounded-xl font-bold"
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Sebelumnya
            </Button>

            {!isLastQ ? (
              <Button
                type="button"
                onClick={() => setCurrentIndex((prev) => prev + 1)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold"
              >
                Selanjutnya <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button
                type="button"
                disabled={submitting}
                onClick={handleSubmit}
                className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-1.5" />
                )}
                Kumpulkan Jawaban
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
