"use client";

import Swal from "sweetalert2";

export const NtoSwal = Swal.mixin({
  background: "#1B1D22",
  color: "#F8FAFC",
  confirmButtonColor: "#2563EB",
  cancelButtonColor: "#334155",
  customClass: {
    container: "!z-[450]",
    popup: "!rounded-3xl !border !border-white/15 !shadow-2xl",
    title: "!text-lg !font-black",
    htmlContainer: "!text-sm !text-slate-300",
    confirmButton: "!rounded-xl !font-bold !px-5 !py-2.5",
    cancelButton: "!rounded-xl !font-bold !px-5 !py-2.5",
  },
});

export function showTutorAnnouncementSwal({
  title,
  message,
  sender,
}: {
  title: string;
  message: string;
  sender?: string;
}) {
  return NtoSwal.fire({
    icon: "info",
    title: title || "Notifikasi dari Tutor",
    html: `
      <div class="space-y-2 text-left">
        ${sender ? `<p class="text-xs font-bold text-indigo-300 uppercase tracking-wider">Dari: ${escapeHtml(sender)}</p>` : ""}
        <p class="text-sm text-slate-200 leading-relaxed whitespace-pre-wrap">${escapeHtml(message)}</p>
      </div>
    `,
    confirmButtonText: "Mengerti",
  });
}

export async function showActivityAlertSwal({
  title,
  onOpenNow,
}: {
  title: string;
  onOpenNow: () => void;
}) {
  const result = await NtoSwal.fire({
    icon: "info",
    title: "Aktivitas Baru Tersedia!",
    html: `<p class="text-sm text-slate-200">Tutor membagikan aktivitas: <strong class="text-white">${escapeHtml(title)}</strong>. Kamu bisa langsung mengerjakannya tanpa keluar dari kelas online.</p>`,
    showCancelButton: true,
    confirmButtonText: "Kerjakan Sekarang",
    cancelButtonText: "Nanti Saja",
  });

  if (result.isConfirmed) {
    onOpenNow();
  }
}

export function showStageStatusSwal({ accepted }: { accepted: boolean }) {
  if (accepted) {
    return NtoSwal.fire({
      icon: "success",
      title: "Anda Dipanggil ke Panggung!",
      text: "Mikrofon Anda kini dapat diaktifkan. Silakan nyalakan Mic di toolbar bawah.",
      confirmButtonText: "Siap!",
    });
  }
  return NtoSwal.fire({
    icon: "info",
    title: "Turun dari Panggung",
    text: "Tutor telah menurunkan Anda kembali ke daftar peserta.",
    confirmButtonText: "Baik",
  });
}

export function showSessionStatusSwal({
  state,
}: {
  state: "paused" | "resumed" | "ended";
}) {
  if (state === "paused") {
    return NtoSwal.fire({
      icon: "warning",
      title: "Sesi Kelas Dijeda",
      text: "Tutor menjeda sesi kelas sebentar. Silakan tunggu hingga sesi dilanjutkan kembali.",
      timer: 3500,
      timerProgressBar: true,
      confirmButtonText: "Oke",
    });
  }
  if (state === "resumed") {
    return NtoSwal.fire({
      icon: "success",
      title: "Sesi Kelas Dilanjutkan!",
      text: "Kelas kembali aktif. Perhatikan peraturan kelas sebelum materi dimulai.",
      timer: 3500,
      timerProgressBar: true,
      confirmButtonText: "Siap",
    });
  }
  return NtoSwal.fire({
    icon: "success",
    title: "Kelas Telah Selesai!",
    text: "Terima kasih sudah mengikuti sesi belajar hari ini.",
    timer: 3500,
    timerProgressBar: true,
    confirmButtonText: "Oke",
  });
}

export async function showPollAlertSwal({
  question,
  onAnswerNow,
}: {
  question: string;
  onAnswerNow: () => void;
}) {
  const result = await NtoSwal.fire({
    icon: "question",
    title: "Polling Langsung dari Tutor",
    html: `<p class="text-sm text-slate-200 font-medium">${escapeHtml(question)}</p>`,
    showCancelButton: true,
    confirmButtonText: "Jawab Sekarang",
    cancelButtonText: "Tutup",
  });
  if (result.isConfirmed) {
    onAnswerNow();
  }
}

export function showPresentationAlertSwal({ title }: { title: string }) {
  return NtoSwal.fire({
    toast: true,
    position: "top-end",
    icon: "info",
    title: `Presentasi Dimulai: ${title || "Slide Canva"}`,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

function escapeHtml(str: string): string {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
