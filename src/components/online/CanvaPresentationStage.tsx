"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import toast from "react-hot-toast";
import {
  Presentation,
  X,
  Lock,
  Unlock,
  Crosshair,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Upload,
  Link2,
  Loader2,
  StopCircle,
  RefreshCw,
} from "lucide-react";

const SyncedPdfSlideViewer = dynamic(
  () => import("./SyncedPdfSlideViewer").then((m) => m.SyncedPdfSlideViewer),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 gap-2 bg-black">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
        <span className="text-xs font-semibold">Menyiapkan penampil slide...</span>
      </div>
    ),
  }
);

export interface PresentationState {
  active: boolean;
  mode: "canva_embed" | "synced_pdf";
  title: string;
  embedUrl?: string;
  pdfUrl?: string;
  page: number;
  totalPages: number;
  zoom: number;
  lockStudentView: boolean;
}

export interface LaserPoint {
  active: boolean;
  x: number;
  y: number;
}

export function parseCanvaEmbedUrl(rawInput: string): string | null {
  let raw = (rawInput || "").trim();
  if (!raw) return null;

  if (raw.toLowerCase().includes("<iframe")) {
    const match = raw.match(/src=["']([^"']+)["']/i);
    if (!match?.[1]) return null;
    raw = match[1].trim();
  }

  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return null;

    const host = url.hostname.toLowerCase();

    if (host.includes("canva.com")) {
      // Normalize /edit or /watch to /view and guarantee ?embed is set
      url.pathname = url.pathname.replace(/\/(edit|watch|view)\/?$/i, "/view");
      if (!url.pathname.endsWith("/view")) {
        const designMatch = url.pathname.match(/(\/design\/[^/]+\/[^/]+)/i);
        if (designMatch) {
          url.pathname = `${designMatch[1]}/view`;
        }
      }

      // Strip utm tracking noise while preserving ?embed
      Array.from(url.searchParams.keys()).forEach((k) => {
        if (k.startsWith("utm_")) url.searchParams.delete(k);
      });
      if (!url.searchParams.has("embed")) {
        url.searchParams.set("embed", "");
      }
      // Clean ?embed= to ?embed for Canva
      return url.toString().replace("embed=", "embed");
    }

    if (host.includes("docs.google.com") && url.pathname.includes("/presentation/")) {
      url.pathname = url.pathname.replace(/\/(edit|present|pub)\/?$/i, "/embed");
      return url.toString();
    }

    return url.toString();
  } catch {
    return null;
  }
}

interface CanvaShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  scheduleId: string;
  currentPresentation: PresentationState;
  onStartPresentation: (next: PresentationState) => void;
}

export function CanvaShareModal({
  isOpen,
  onClose,
  scheduleId,
  currentPresentation,
  onStartPresentation,
}: CanvaShareModalProps) {
  const supabase = createClient();
  const [tab, setTab] = useState<"canva_embed" | "synced_pdf">(
    currentPresentation.mode || "canva_embed"
  );
  const [title, setTitle] = useState(currentPresentation.title || "");
  const [canvaInput, setCanvaInput] = useState(currentPresentation.embedUrl || "");
  const [lockStudentView, setLockStudentView] = useState(
    currentPresentation.lockStudentView ?? true
  );
  const [pdfUrl, setPdfUrl] = useState(currentPresentation.pdfUrl || "");
  const [uploadingPdf, setUploadingPdf] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setTab(currentPresentation.mode || "canva_embed");
      setTitle(currentPresentation.title || "");
      setCanvaInput(currentPresentation.embedUrl || "");
      setLockStudentView(currentPresentation.lockStudentView ?? true);
      setPdfUrl(currentPresentation.pdfUrl || "");
    }
  }, [isOpen, currentPresentation]);

  if (!isOpen) return null;

  const handleUploadPdf = async (file: File) => {
    if (!file || file.type !== "application/pdf") {
      toast.error("Mohon pilih file berformat PDF.");
      return;
    }
    setUploadingPdf(true);
    const toastId = toast.loading("Mengunggah slide PDF Canva...");
    try {
      const filePath = `nto-slides/${scheduleId}_${Date.now()}.pdf`;
      const { error } = await supabase.storage
        .from("class_documentation")
        .upload(filePath, file);

      if (error) throw error;

      const { data } = supabase.storage
        .from("class_documentation")
        .getPublicUrl(filePath);

      setPdfUrl(data.publicUrl);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.pdf$/i, ""));
      }
      toast.success("Slide PDF siap ditampilkan!", { id: toastId });
    } catch (err: any) {
      toast.error(
        `Gagal unggah PDF (${err?.message || "storage error"}). Gunakan URL PDF langsung jika perlu.`,
        { id: toastId }
      );
    } finally {
      setUploadingPdf(false);
    }
  };

  const handleSubmitCanva = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseCanvaEmbedUrl(canvaInput);
    if (!parsed) {
      toast.error("Masukkan link Canva / kode embed <iframe> yang valid (HTTPS).");
      return;
    }

    onStartPresentation({
      active: true,
      mode: "canva_embed",
      title: title.trim() || "Presentasi Canva",
      embedUrl: parsed,
      page: 1,
      totalPages: 1,
      zoom: 1,
      lockStudentView,
    });
    onClose();
  };

  const handleSubmitPdf = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pdfUrl.trim()) {
      toast.error("Unggah file PDF atau tempel URL PDF terlebih dahulu.");
      return;
    }
    onStartPresentation({
      active: true,
      mode: "synced_pdf",
      title: title.trim() || "Slide Materi",
      pdfUrl: pdfUrl.trim(),
      page: 1,
      totalPages: 1,
      zoom: 1,
      lockStudentView: true,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[220] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#1E2028] border border-white/15 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl text-white">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-[#252832]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-300 flex items-center justify-center">
              <Presentation className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black">Bagikan Canva / Slide Langsung</h3>
              <p className="text-[11px] text-slate-400">
                Tampil langsung di panggung utama tanpa share screen OS
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 p-2 gap-2 bg-[#171920] border-b border-white/10">
          <button
            type="button"
            onClick={() => setTab("canva_embed")}
            className={cn(
              "py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5",
              tab === "canva_embed"
                ? "bg-purple-600 text-white shadow"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <Link2 className="w-3.5 h-3.5" /> Link / Embed Canva
          </button>
          <button
            type="button"
            onClick={() => setTab("synced_pdf")}
            className={cn(
              "py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5",
              tab === "synced_pdf"
                ? "bg-indigo-600 text-white shadow"
                : "text-slate-400 hover:text-white hover:bg-white/5"
            )}
          >
            <Upload className="w-3.5 h-3.5" /> Slide PDF Canva (Sinkron Penuh)
          </button>
        </div>

        <div className="p-6">
          {tab === "canva_embed" ? (
            <form onSubmit={handleSubmitCanva} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Judul Presentasi (Opsional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Materi Hukum Newton"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121418] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Link Canva atau Kode Embed (&lt;iframe&gt;) <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={canvaInput}
                  onChange={(e) => setCanvaInput(e.target.value)}
                  placeholder="Tempel link canva.com/design/... atau kode HTML <iframe> dari menu Bagikan -> Lainnya -> Sematkan di Canva"
                  className="w-full p-3 rounded-xl bg-[#121418] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-purple-500 min-h-[96px]"
                  required
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-white/5 border border-white/10 cursor-pointer">
                <input
                  type="checkbox"
                  checked={lockStudentView}
                  onChange={(e) => setLockStudentView(e.target.checked)}
                  className="rounded border-white/20 bg-[#121418] text-purple-500"
                />
                <span className="text-xs font-semibold text-slate-200">
                  Kunci layar siswa (siswa tidak bisa klik/menggerakkan embed sendiri)
                </span>
              </label>

              <div className="p-3 rounded-xl bg-purple-500/10 border border-purple-400/25 text-[11px] text-purple-200 leading-relaxed">
                <strong>Tips Sinkronisasi Slide:</strong> Canva membatasi kontrol otomatis halaman iframe lintas-domain. Jika ingin perpindahan slide dari Tutor langsung otomatis menggerakkan layar semua siswa 100%, gunakan tab <strong>Slide PDF Canva (Sinkron Penuh)</strong>.
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  className="bg-white/10 hover:bg-white/15 text-white border-none rounded-xl font-bold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  className="bg-purple-600 hover:bg-purple-700 text-white rounded-xl font-black"
                >
                  Tampilkan di Layar Utama
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmitPdf} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Judul Slide (Opsional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Bab 4 - Getaran & Gelombang"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121418] border border-white/15 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Unggah PDF Hasil Export Canva
                </label>
                <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-white/20 hover:border-indigo-400 bg-[#121418] cursor-pointer transition-colors text-center">
                  {uploadingPdf ? (
                    <Loader2 className="w-6 h-6 animate-spin text-indigo-400 mb-2" />
                  ) : (
                    <Upload className="w-6 h-6 text-indigo-400 mb-2" />
                  )}
                  <span className="text-xs font-bold text-slate-200">
                    {uploadingPdf ? "Mengunggah PDF..." : "Klik untuk pilih file PDF Canva"}
                  </span>
                  <span className="text-[11px] text-slate-400 mt-1">
                    Di Canva: Bagikan → Unduh → PDF Standar
                  </span>
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    disabled={uploadingPdf}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadPdf(file);
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1.5">
                  Atau Tempel URL File PDF
                </label>
                <input
                  type="url"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#121418] border border-white/15 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={onClose}
                  className="bg-white/10 hover:bg-white/15 text-white border-none rounded-xl font-bold"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={uploadingPdf || !pdfUrl.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-black"
                >
                  Mulai Presentasi Sinkron
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

interface CanvaPresentationStageProps {
  presentation: PresentationState;
  isTutor: boolean;
  laserPoint: LaserPoint | null;
  onUpdatePresentation?: (patch: Partial<PresentationState>) => void;
  onStopPresentation?: () => void;
  onOpenChangeModal?: () => void;
  onLaserMove?: (point: LaserPoint) => void;
}

export function CanvaPresentationStage({
  presentation,
  isTutor,
  laserPoint,
  onUpdatePresentation,
  onStopPresentation,
  onOpenChangeModal,
  onLaserMove,
}: CanvaPresentationStageProps) {
  const [laserEnabled, setLaserEnabled] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const lastLaserEmitRef = useRef<number>(0);

  // Tutor keyboard navigation for synced PDF slides
  useEffect(() => {
    if (!isTutor || presentation.mode !== "synced_pdf") return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.key === "ArrowRight" || e.key === "PageDown") {
        e.preventDefault();
        const nextPage = Math.min(
          presentation.totalPages || presentation.page + 1,
          presentation.page + 1
        );
        if (nextPage !== presentation.page) {
          onUpdatePresentation?.({ page: nextPage });
        }
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        const prevPage = Math.max(1, presentation.page - 1);
        if (prevPage !== presentation.page) {
          onUpdatePresentation?.({ page: prevPage });
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isTutor, presentation.mode, presentation.page, presentation.totalPages, onUpdatePresentation]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isTutor || !laserEnabled || !canvasRef.current) return;
    const now = Date.now();
    if (now - lastLaserEmitRef.current < 50) return;
    lastLaserEmitRef.current = now;

    const rect = canvasRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    onLaserMove?.({ active: true, x, y });
  };

  const handlePointerLeave = () => {
    if (!isTutor || !laserEnabled) return;
    onLaserMove?.({ active: false, x: 0, y: 0 });
  };

  return (
    <div className="w-full h-full relative bg-[#0B0D11] flex flex-col overflow-hidden rounded-2xl">
      {/* Top Status Badge */}
      <div className="absolute top-3 left-3 z-30 flex items-center gap-2 pointer-events-none">
        <div className="bg-purple-600/90 backdrop-blur-md px-3 py-1.5 rounded-xl text-white flex items-center gap-2 shadow-lg">
          <Presentation className="w-4 h-4 shrink-0" />
          <span className="text-xs font-bold truncate max-w-[180px] sm:max-w-xs">
            {presentation.title || "Presentasi Canva"}
          </span>
          {presentation.mode === "synced_pdf" && (
            <span className="bg-white/20 px-1.5 py-0.5 rounded text-[10px] font-black">
              Slide {presentation.page}/{presentation.totalPages || "?"}
            </span>
          )}
        </div>
        {!isTutor && presentation.lockStudentView && (
          <div className="bg-[#1B1D22]/85 backdrop-blur-md border border-white/15 px-2.5 py-1.5 rounded-xl text-slate-200 flex items-center gap-1.5 text-[11px] font-bold shadow">
            <Lock className="w-3 h-3 text-amber-400" />
            <span>Dikontrol Tutor</span>
          </div>
        )}
      </div>

      {/* Main Slide Canvas */}
      <div
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        className="flex-1 min-h-0 relative flex items-center justify-center overflow-hidden"
      >
        {presentation.mode === "canva_embed" && presentation.embedUrl ? (
          <>
            <iframe
              src={presentation.embedUrl}
              allow="fullscreen"
              allowFullScreen
              title={presentation.title || "Presentasi Canva"}
              className={cn(
                "w-full h-full border-0 bg-black",
                !isTutor && presentation.lockStudentView && "pointer-events-none"
              )}
            />
            {!isTutor && presentation.lockStudentView && (
              <div
                className="absolute inset-0 z-10 cursor-default"
                title="Tampilan dikontrol penuh oleh Tutor"
              />
            )}
          </>
        ) : presentation.mode === "synced_pdf" && presentation.pdfUrl ? (
          <SyncedPdfSlideViewer
            pdfUrl={presentation.pdfUrl}
            pageNumber={presentation.page}
            zoom={presentation.zoom}
            onTotalPagesLoaded={(n) => {
              if (isTutor && n > 0 && n !== presentation.totalPages) {
                onUpdatePresentation?.({ totalPages: n });
              }
            }}
          />
        ) : (
          <div className="text-slate-400 text-sm">Sumber presentasi tidak tersedia.</div>
        )}

        {/* Transparent Laser Capture Overlay for Tutor */}
        {isTutor && laserEnabled && (
          <div className="absolute inset-0 z-20 cursor-crosshair bg-transparent" />
        )}

        {/* Synced Red Laser Pointer Dot */}
        {laserPoint?.active && (
          <div
            className="absolute w-4 h-4 rounded-full bg-red-500 shadow-[0_0_16px_4px_rgba(239,68,68,0.9)] ring-2 ring-white/80 pointer-events-none z-30 -translate-x-1/2 -translate-y-1/2 transition-all duration-75"
            style={{ left: `${laserPoint.x}%`, top: `${laserPoint.y}%` }}
          />
        )}
      </div>

      {/* Tutor-Only Slide Control Bar */}
      {isTutor && (
        <div className="h-12 px-3 sm:px-4 bg-[#1B1D22]/95 border-t border-white/10 flex items-center justify-between gap-2 shrink-0 z-30 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-1.5 sm:gap-2">
            {presentation.mode === "synced_pdf" ? (
              <>
                <Button
                  type="button"
                  size="sm"
                  disabled={presentation.page <= 1}
                  onClick={() =>
                    onUpdatePresentation?.({
                      page: Math.max(1, presentation.page - 1),
                    })
                  }
                  className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" /> Prev
                </Button>
                <span className="text-xs font-black text-slate-200 px-2 tabular-nums whitespace-nowrap">
                  Slide {presentation.page} / {presentation.totalPages || "?"}
                </span>
                <Button
                  type="button"
                  size="sm"
                  disabled={
                    presentation.totalPages > 0 &&
                    presentation.page >= presentation.totalPages
                  }
                  onClick={() =>
                    onUpdatePresentation?.({
                      page: Math.min(
                        presentation.totalPages || presentation.page + 1,
                        presentation.page + 1
                      ),
                    })
                  }
                  className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
                >
                  Next <ChevronRight className="w-4 h-4 ml-1" />
                </Button>
                <div className="w-px h-5 bg-white/10 mx-1" />
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePresentation?.({
                      zoom: Math.max(0.75, Number((presentation.zoom - 0.15).toFixed(2))),
                    })
                  }
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
                  title="Perkecil Slide"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePresentation?.({
                      zoom: Math.min(1.5, Number((presentation.zoom + 0.15).toFixed(2))),
                    })
                  }
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200"
                  title="Perbesar Slide"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onUpdatePresentation?.({
                    lockStudentView: !presentation.lockStudentView,
                  })
                }
                className={cn(
                  "h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap",
                  presentation.lockStudentView
                    ? "bg-amber-500/20 text-amber-300 border border-amber-400/30"
                    : "bg-white/10 text-slate-300"
                )}
              >
                {presentation.lockStudentView ? (
                  <>
                    <Lock className="w-3.5 h-3.5" /> Layar Siswa Terkunci
                  </>
                ) : (
                  <>
                    <Unlock className="w-3.5 h-3.5" /> Siswa Bisa Klik
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                const next = !laserEnabled;
                setLaserEnabled(next);
                if (!next) onLaserMove?.({ active: false, x: 0, y: 0 });
              }}
              className={cn(
                "h-8 px-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap",
                laserEnabled
                  ? "bg-red-500 text-white shadow"
                  : "bg-white/10 hover:bg-white/20 text-slate-200"
              )}
            >
              <Crosshair className="w-3.5 h-3.5" />
              <span>Laser</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              type="button"
              size="sm"
              onClick={onOpenChangeModal}
              className="h-8 px-2.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold"
            >
              <RefreshCw className="w-3.5 h-3.5 mr-1" /> Ganti Slide
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={onStopPresentation}
              className="h-8 px-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
            >
              <StopCircle className="w-3.5 h-3.5 mr-1" /> Hentikan
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
