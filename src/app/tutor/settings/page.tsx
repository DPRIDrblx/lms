"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import toast from "react-hot-toast";
import {
  User,
  Video,
  CheckCircle2,
  Copy,
  Lock,
  Save,
  Sparkles,
  Radio,
  ShieldCheck,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function TutorSettingsPage() {
  const { profile, refreshProfile } = useAuth();
  const supabase = createClient();

  const [isNtoAvailable, setIsNtoAvailable] = useState(false);
  const [ntoLoading, setNtoLoading] = useState(true);
  const [ntoSaving, setNtoSaving] = useState(false);

  const [fullName, setFullName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    setFullName(profile.full_name || "");
    setAvatarUrl(profile.avatar_url || "");

    let active = true;
    const loadNtoStatus = async () => {
      setNtoLoading(true);
      const { data, error } = await supabase
        .from("profiles")
        .select("is_nto_available")
        .eq("id", profile.id)
        .single();

      if (active) {
        if (!error && data) {
          setIsNtoAvailable(Boolean((data as any).is_nto_available));
        } else {
          setIsNtoAvailable(Boolean(profile.is_nto_available));
        }
        setNtoLoading(false);
      }
    };
    loadNtoStatus();
    return () => {
      active = false;
    };
  }, [profile?.id, profile?.full_name, profile?.avatar_url, profile?.is_nto_available, supabase]);

  const handleToggleNto = async () => {
    if (!profile?.id || ntoSaving) return;
    const nextValue = !isNtoAvailable;
    setNtoSaving(true);
    setIsNtoAvailable(nextValue);

    const { error } = await supabase
      .from("profiles")
      .update({ is_nto_available: nextValue })
      .eq("id", profile.id);

    setNtoSaving(false);

    if (error) {
      setIsNtoAvailable(!nextValue);
      toast.error(
        error.message?.includes("is_nto_available")
          ? "Kolom database belum tersedia. Jalankan migrasi SQL clinic-and-nto-enhancements.sql terlebih dahulu."
          : `Gagal memperbarui status NTO: ${error.message}`
      );
      return;
    }

    await refreshProfile();
    toast.success(
      nextValue
        ? "Status NTO Aktif! Siswa dan Operator sekarang bisa memilih Anda untuk Klinik Tutor Online."
        : "Status NTO dinonaktifkan. Anda tidak muncul di pilihan Klinik Online."
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile?.id) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: fullName.trim(),
        avatar_url: avatarUrl.trim() || null,
      })
      .eq("id", profile.id);
    setSavingProfile(false);

    if (error) {
      toast.error(`Gagal menyimpan profil: ${error.message}`);
    } else {
      await refreshProfile();
      toast.success("Profil tutor berhasil diperbarui!");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast.error("Password baru minimal 6 karakter");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Konfirmasi password tidak cocok");
      return;
    }
    setSavingPassword(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSavingPassword(false);

    if (error) {
      toast.error(`Gagal mengganti password: ${error.message}`);
    } else {
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password berhasil diperbarui!");
    }
  };

  const handleCopyId = () => {
    if (!profile?.id) return;
    navigator.clipboard.writeText(profile.id);
    setCopiedId(true);
    toast.success("ID Tutor disalin");
    setTimeout(() => setCopiedId(false), 2000);
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20 font-sans">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Pengaturan Akun Tutor</h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Atur ketersediaan NIA Tutoring Online (NTO), profil, dan keamanan akun Anda.
          </p>
        </div>
        <div
          className={cn(
            "inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-xs font-black border self-start sm:self-auto",
            isNtoAvailable
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-slate-100 text-slate-600 border-slate-200"
          )}
        >
          <Radio className={cn("w-4 h-4", isNtoAvailable && "animate-pulse text-emerald-600")} />
          Status NTO: {isNtoAvailable ? "AKTIF (Siap Klinik Online)" : "NONAKTIF"}
        </div>
      </header>

      {/* NTO Availability Card (Prominent) */}
      <div
        className={cn(
          "rounded-3xl p-6 sm:p-8 border-2 transition-all shadow-sm relative overflow-hidden",
          isNtoAvailable
            ? "bg-gradient-to-br from-indigo-900 via-blue-900 to-indigo-950 text-white border-indigo-700"
            : "bg-white text-slate-800 border-slate-200"
        )}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
          <div className="flex items-start gap-4">
            <div
              className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 border",
                isNtoAvailable
                  ? "bg-emerald-500/20 border-emerald-400/40 text-emerald-300"
                  : "bg-indigo-50 border-indigo-100 text-indigo-600"
              )}
            >
              <Video className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className={cn(
                    "text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full",
                    isNtoAvailable
                      ? "bg-emerald-400/20 text-emerald-300 border border-emerald-400/30"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  NIA Tutoring Online (NTO)
                </span>
                {isNtoAvailable && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-white/15 text-amber-200">
                    <Sparkles className="w-3 h-3" /> Muncul di Klinik Online
                  </span>
                )}
              </div>
              <h2 className="text-xl font-black">
                Status Ketersediaan Klinik Tutor Online (NTO)
              </h2>
              <p
                className={cn(
                  "text-sm mt-1 max-w-2xl leading-relaxed",
                  isNtoAvailable ? "text-indigo-100" : "text-slate-500"
                )}
              >
                Aktifkan toggle ini jika Anda bersedia menerima pengajuan{" "}
                <strong>Klinik Tutor secara Online (NTO)</strong>. Ketika aktif, nama Anda akan
                tampil di daftar Tutor NTO saat Siswa atau Operator Les membuat sesi Klinik Online.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0 self-start md:self-center">
            <button
              type="button"
              disabled={ntoLoading || ntoSaving}
              onClick={handleToggleNto}
              aria-label="Toggle Status NTO"
              className={cn(
                "relative inline-flex h-10 w-20 items-center rounded-full p-1 transition-all shadow-inner cursor-pointer disabled:opacity-60",
                isNtoAvailable ? "bg-emerald-500" : "bg-slate-300"
              )}
            >
              <span
                className={cn(
                  "inline-flex h-8 w-8 transform items-center justify-center rounded-full bg-white shadow-md transition-transform",
                  isNtoAvailable ? "translate-x-10" : "translate-x-0"
                )}
              >
                {ntoSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                ) : (
                  <Video
                    className={cn(
                      "w-4 h-4",
                      isNtoAvailable ? "text-emerald-600" : "text-slate-400"
                    )}
                  />
                )}
              </span>
            </button>
            <div className="text-left">
              <p className="text-sm font-black">
                {ntoLoading ? "Memuat..." : isNtoAvailable ? "Aktif" : "Nonaktif"}
              </p>
              <p className={cn("text-xs", isNtoAvailable ? "text-indigo-200" : "text-slate-400")}>
                Klik untuk ubah
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Preview Card */}
        <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col items-center text-center">
          <div className="w-24 h-24 rounded-full bg-indigo-50 border-4 border-indigo-100 overflow-hidden flex items-center justify-center mb-4 shadow-sm">
            {avatarUrl || profile?.avatar_url ? (
              <img
                src={avatarUrl || profile?.avatar_url || ""}
                alt={fullName || "Tutor"}
                className="w-full h-full object-cover"
              />
            ) : (
              <User className="w-10 h-10 text-indigo-500" />
            )}
          </div>
          <h3 className="text-lg font-black text-slate-900">{profile?.full_name || "Tutor"}</h3>
          <span className="text-[11px] font-black uppercase tracking-widest text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full mt-1">
            Tutor NIA
          </span>

          <div className="w-full mt-6 pt-5 border-t border-slate-100 text-left">
            <p className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-2">
              ID Akun Tutor
            </p>
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
              <span className="text-xs font-mono text-slate-600 truncate flex-1">
                {profile?.id || "-"}
              </span>
              <button
                type="button"
                onClick={handleCopyId}
                className="p-1.5 rounded-lg hover:bg-white text-slate-500 hover:text-slate-800 transition-colors"
                title="Salin ID"
              >
                {copiedId ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Profile & Password Forms */}
        <div className="lg:col-span-2 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Informasi Profil</h3>
                <p className="text-xs text-slate-500">Perbarui nama tampilan dan foto profil Anda</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="Nama Tutor"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  URL Foto Profil (Opsional)
                </label>
                <input
                  type="url"
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="https://..."
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                loading={savingProfile}
                className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold px-5"
              >
                <Save className="w-4 h-4 mr-2" /> Simpan Profil
              </Button>
            </div>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Keamanan & Password</h3>
                <p className="text-xs text-slate-500">Ubah kata sandi akun Anda secara berkala</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Password Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Minimal 6 karakter"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Konfirmasi Password Baru
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    placeholder="Ulangi password baru"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="submit"
                loading={savingPassword}
                className="bg-slate-800 hover:bg-slate-900 text-white rounded-xl font-bold px-5"
              >
                Perbarui Password
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
