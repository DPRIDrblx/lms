"use client";

import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import "react-pdf/dist/Page/AnnotationLayer.css";
import "react-pdf/dist/Page/TextLayer.css";
import { Loader2 } from "lucide-react";

pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface SyncedPdfSlideViewerProps {
  pdfUrl: string;
  pageNumber: number;
  zoom: number;
  onTotalPagesLoaded?: (numPages: number) => void;
}

export function SyncedPdfSlideViewer({
  pdfUrl,
  pageNumber,
  zoom,
  onTotalPagesLoaded,
}: SyncedPdfSlideViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(entry.contentRect.width);
        }
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const safeWidth = Math.max(280, Math.min(containerWidth - 24, 1100)) * zoom;

  return (
    <div
      ref={containerRef}
      className="w-full h-full flex items-center justify-center overflow-auto p-2 bg-black"
    >
      <Document
        file={pdfUrl}
        onLoadSuccess={({ numPages }) => onTotalPagesLoaded?.(numPages)}
        loading={
          <div className="flex flex-col items-center justify-center py-12 text-slate-300 gap-2">
            <Loader2 className="w-8 h-8 animate-spin text-indigo-400" />
            <span className="text-xs font-semibold">Memuat slide PDF...</span>
          </div>
        }
        error={
          <div className="p-6 text-center text-red-400 text-sm font-bold">
            Gagal memuat file slide PDF. Pastikan URL dapat diakses publik.
          </div>
        }
      >
        <Page
          pageNumber={Math.max(1, pageNumber)}
          width={safeWidth}
          renderAnnotationLayer={false}
          renderTextLayer={false}
          className="shadow-2xl rounded-lg overflow-hidden"
        />
      </Document>
    </div>
  );
}
