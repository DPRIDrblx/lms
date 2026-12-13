"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Trash2, Plus, Users, Link2, KeyRound, FileText, ChevronRight, Edit3, MapPin, CalendarClock, ArrowLeftRight, UserCheck } from "lucide-react";
import toast from "react-hot-toast";
import { Modal } from "@/components/ui/modal";
import {
  RescheduleModal,
  TransferTutorModal,
  toLocalDateInput,
  toLocalTimeInput,
} from "@/components/schedules/ScheduleActionModals";



export default function CenterSchedulesManager() {
  const supabase = createClient();
  const [schedules, setSchedules] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [tutors, setTutors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Form State
  const [title, setTitle] = useState("");
  const [scheduleDate, setScheduleDate] = useState("");
  const [scheduleTime, setScheduleTime] = useState("");
  const [description, setDescription] = useState("");
  const [targetClassIds, setTargetClassIds] = useState<string[]>([]);
  const [driveLink, setDriveLink] = useState("");
  const [colorTheme, setColorTheme] = useState("ocean_blue");
  const [branchId, setBranchId] = useState("");
  const [tutorId, setTutorId] = useState("");
  const [isOnline, setIsOnline] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Action Modals State
  const [rescheduleTarget, setRescheduleTarget] = useState<any>(null);
  const [transferTarget, setTransferTarget] = useState<any>(null);

  // Summary Modal State
  const [isSummaryModalOpen, setIsSummaryModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState<any>(null);
  const [summaryText, setSummaryText] = useState("");
  const [isSavingSummary, setIsSavingSummary] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    // Fetch classes (filter for center classes only)
    const { data: clsData } = await supabase.from("classes").select("*").order("name");
    const regularClasses = ["7A", "7B", "7C", "7D", "8A", "8B", "8C", "8D", "9A", "9B", "9C", "9D"];
    if (clsData) setClasses(clsData.filter((c: any) => !regularClasses.includes(c.name)));

    // Fetch branches
    const { data: branchData } = await supabase.from("nia_branches").select("*").order("name");
    if (branchData) setBranches(branchData);

    // Fetch tutors
    try {
      const res = await fetch("/api/tutors");
      if (res.ok) {
        const tutorList = await res.json();
        if (Array.isArray(tutorList)) setTutors(tutorList);
      } else {
        const { data: fallbackTutors } = await supabase
          .from("profiles")
          .select("id, full_name, avatar_url")
          .eq("role", "tutor")
          .order("full_name");
        if (fallbackTutors) setTutors(fallbackTutors);
      }
    } catch {
      const { data: fallbackTutors } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url")
        .eq("role", "tutor")
        .order("full_name");
      if (fallbackTutors) setTutors(fallbackTutors);
    }

    // Fetch schedules
    const { data: schedData } = await supabase
      .from("center_schedules")
      .select("*, classes(name), tutor:tutor_id(id, full_name, avatar_url)")
      .order("schedule_time", { ascending: true });
    if (schedData) setSchedules(schedData);
    
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const generateAttendanceCode = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  };

  const handleAddOrEditSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !scheduleDate || !scheduleTime || targetClassIds.length === 0) {
      toast.error("Mohon lengkapi semua field wajib");
      return;
    }

    const timestamp = new Date(`${scheduleDate}T${scheduleTime}`).toISOString();
    
    if (editingId) {
      const { error } = await supabase.from("center_schedules").update({
        title,
        schedule_time: timestamp,
        description,
        target_class_ids: targetClassIds,
        class_id: targetClassIds[0] || null, // Fallback
        drive_link: driveLink,
        color_theme: colorTheme,
        branch_id: branchId || null,
        tutor_id: tutorId || null,
        is_online: isOnline
      }).eq("id", editingId);

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Jadwal Les berhasil diubah");
        resetForm();
        fetchData();
      }
    } else {
      const attendanceCode = generateAttendanceCode();
      const { error } = await supabase.from("center_schedules").insert({
        title,
        schedule_time: timestamp,
        description,
        target_class_ids: targetClassIds,
        class_id: targetClassIds[0] || null, // Fallback
        drive_link: driveLink,
        attendance_code: attendanceCode,
        color_theme: colorTheme,
        branch_id: branchId || null,
        tutor_id: tutorId || null,
        is_online: isOnline
      });

      if (error) {
        toast.error(error.message);
      } else {
        toast.success("Jadwal Les berhasil ditambahkan");
        resetForm();
        fetchData();
      }
    }
  };

  const resetForm = () => {
    setTitle("");
    setScheduleDate("");
    setScheduleTime("");
    setDescription("");
    setDriveLink("");
    setColorTheme("ocean_blue");
    setBranchId("");
    setTutorId("");
    setIsOnline(false);
    setTargetClassIds([]);
    setEditingId(null);
  };

  const handleEditClick = (schedule: any) => {
    setTitle(schedule.title);
    setScheduleDate(toLocalDateInput(schedule.schedule_time));
    setScheduleTime(toLocalTimeInput(schedule.schedule_time));
    setDescription(schedule.description || "");
    setTargetClassIds(schedule.target_class_ids || (schedule.class_id ? [schedule.class_id] : []));
    setDriveLink(schedule.drive_link || "");
    setColorTheme(schedule.color_theme || "ocean_blue");
    setBranchId(schedule.branch_id || "");
    setTutorId(schedule.tutor_id || "");
    setIsOnline(schedule.is_online || false);
    setEditingId(schedule.id);
    
    // Scroll to form (mobile friendly)
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Yakin ingin menghapus jadwal ini?")) return;
    
    const { error } = await supabase.from("center_schedules").delete().eq("id", id);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Jadwal berhasil dihapus");
      fetchData();
    }
  };

  const handleOpenSummary = (schedule: any) => {
    setSelectedSchedule(schedule);
    setSummaryText(schedule.summary || "");
    setIsSummaryModalOpen(true);
  };

  const handleSaveSummary = async () => {
    if (!selectedSchedule) return;
    setIsSavingSummary(true);

    const { error } = await supabase
      .from("center_schedules")
      .update({ summary: summaryText })
      .eq("id", selectedSchedule.id);

    setIsSavingSummary(false);

    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Ringkasan berhasil disimpan");
      setIsSummaryModalOpen(false);
      fetchData();
    }
  };

  return (
    <div className="space-y-8 pb-20">
      <div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Manajemen Jadwal Les</h1>
        <p className="text-slate-500 font-medium mt-1">Kelola jadwal les interaktif untuk kelas Center (7E, 8E, 9E)</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT PANEL: Form */}
        <div className="lg:col-span-1 space-y-6">
          <Card className="p-6 border-slate-200 shadow-sm rounded-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                {editingId ? <Edit3 className="w-5 h-5 text-blue-500" /> : <Plus className="w-5 h-5 text-blue-500" />}
                {editingId ? "Ubah Jadwal" : "Tambah Jadwal Baru"}
              </h2>
              {editingId && (
                <Button variant="ghost" size="sm" onClick={resetForm} className="text-slate-500">Batal</Button>
              )}
            </div>
            
            <form onSubmit={handleAddOrEditSchedule} className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Target Kelas</label>
                <div className="grid grid-cols-2 gap-2">
                  {classes.map(c => (
                    <label key={c.id} className="flex items-center gap-2 p-2 border border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50 transition-colors">
                      <input 
                        type="checkbox" 
                        className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                        checked={targetClassIds.includes(c.id)}
                        onChange={(e) => {
                          if (e.target.checked) setTargetClassIds([...targetClassIds, c.id]);
                          else setTargetClassIds(targetClassIds.filter(id => id !== c.id));
                        }}
                      />
                      <span className="text-sm font-semibold text-slate-700">{c.name}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Cabang (Opsional)</label>
                <select 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 disabled:opacity-50"
                  value={branchId}
                  onChange={(e) => setBranchId(e.target.value)}
                  disabled={isOnline}
                >
                  <option value="">-- Bebas Cabang / Tentukan Nanti --</option>
                  {branches.map(b => (
                    <option key={b.id} value={b.id}>{b.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Tutor Pengajar (Opsional)</label>
                <select 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={tutorId}
                  onChange={(e) => setTutorId(e.target.value)}
                >
                  <option value="">-- Terbuka untuk Diklaim Tutor --</option>
                  {tutors.map(t => (
                    <option key={t.id} value={t.id}>{t.full_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="flex items-center gap-3 p-3 border border-indigo-200 bg-indigo-50/50 rounded-xl cursor-pointer hover:bg-indigo-50 transition-colors">
                  <input 
                    type="checkbox" 
                    className="w-5 h-5 text-indigo-600 rounded border-indigo-300 focus:ring-indigo-500"
                    checked={isOnline}
                    onChange={(e) => {
                      setIsOnline(e.target.checked);
                      if (e.target.checked) setBranchId("");
                    }}
                  />
                  <div className="flex flex-col">
                    <span className="text-sm font-bold text-indigo-900">Jadikan Kelas Online (NIA Tutoring Online)</span>
                    <span className="text-xs text-indigo-600">Siswa akan bergabung via panggung virtual</span>
                  </div>
                </label>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Warna Tema (Premium)</label>
                <select 
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={colorTheme}
                  onChange={(e) => setColorTheme(e.target.value)}
                >
                  <option value="ocean_blue">Ocean Blue</option>
                  <option value="sunset_orange">Sunset Orange</option>
                  <option value="royal_purple">Royal Purple</option>
                  <option value="emerald_green">Emerald Green</option>
                  <option value="slate_gray">Slate Gray</option>
                  <option value="ruby_red">Ruby Red</option>
                  <option value="golden_yellow">Golden Yellow</option>
                  <option value="midnight_indigo">Midnight Indigo</option>
                  <option value="cherry_blossom">Cherry Blossom</option>
                  <option value="forest_pine">Forest Pine</option>
                  <option value="cyberpunk_neon">Cyberpunk Neon</option>
                  <option value="lavender_mist">Lavender Mist</option>
                  <option value="obsidian_dark">Obsidian Dark</option>
                  <option value="peach_sunrise">Peach Sunrise</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Judul / Materi</label>
                <input 
                  type="text"
                  placeholder="Contoh: Pendalaman Materi IPA"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Bahan Ajar (Link G-Drive)</label>
                <div className="relative">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="url"
                    placeholder="https://drive.google.com/..."
                    className="w-full pl-10 pr-3 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    value={driveLink}
                    onChange={(e) => setDriveLink(e.target.value)}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Tanggal</label>
                  <input 
                    type="date"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    value={scheduleDate}
                    onChange={(e) => setScheduleDate(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-slate-700 mb-1">Jam Mulai</label>
                  <input 
                    type="time"
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    value={scheduleTime}
                    onChange={(e) => setScheduleTime(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-1">Deskripsi / Ruangan (Opsional)</label>
                <textarea 
                  placeholder="Contoh: Bawa buku cetak IPA, di Ruang Center 1"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 resize-none h-24"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-6 rounded-xl">
                {editingId ? "Simpan Perubahan" : "Simpan Jadwal"}
              </Button>
            </form>
          </Card>
        </div>

        {/* RIGHT PANEL: Schedule List */}
        <div className="lg:col-span-2 space-y-4">
          {loading ? (
            <div className="h-40 flex items-center justify-center">
              <div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full" />
            </div>
          ) : schedules.length === 0 ? (
            <div className="bg-slate-50 border border-dashed border-slate-200 rounded-2xl p-12 text-center">
              <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-slate-500 font-medium">Belum ada jadwal les yang terdaftar.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {schedules.map((s) => {
                const dateObj = new Date(s.schedule_time);
                return (
                  <Card key={s.id} className="p-0 border-slate-200 shadow-sm hover:shadow-md transition-all rounded-2xl relative group overflow-hidden flex flex-col h-full">
                    <div className="absolute top-0 left-0 w-2 h-full bg-blue-500" />
                    
                    <div className="p-5 flex-1">
                      <div className="flex justify-between items-start mb-3 ml-2">
                        <div className="bg-slate-100 text-slate-600 px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1">
                          <Users className="w-3 h-3" />
                          {s.target_class_ids && s.target_class_ids.length > 0 
                            ? s.target_class_ids.map((id: string) => classes.find(c => c.id === id)?.name).filter(Boolean).join(", ")
                            : (s.classes?.name || "Semua Kelas")}
                        </div>
                        <div className="flex gap-1">
                          <button 
                            onClick={() => handleEditClick(s)}
                            className="p-2 text-blue-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Ubah Jadwal"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(s.id)}
                            className="p-2 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Hapus Jadwal"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <h3 className="font-black text-lg text-slate-800 ml-2 mb-3 leading-tight flex items-center flex-wrap gap-2">
                        {s.title}
                        {s.is_online && (
                          <span className="inline-flex items-center gap-1 bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse"></span> Online
                          </span>
                        )}
                        {s.is_rescheduled && (
                          <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider">
                            <CalendarClock className="w-3 h-3" /> Dijadwalkan Ulang
                          </span>
                        )}
                      </h3>
                      
                      <div className="ml-2 space-y-2 text-sm text-slate-500 font-medium mb-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-blue-500" />
                          {dateObj.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-4 h-4 text-amber-500" />
                          {dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                        </div>
                        <div className={`flex items-center gap-2 w-fit px-2.5 py-1 rounded-md text-xs font-bold ${
                          s.tutor?.full_name
                            ? "text-teal-700 bg-teal-50"
                            : "text-amber-700 bg-amber-50"
                        }`}>
                          <UserCheck className="w-3.5 h-3.5" />
                          Tutor: {s.tutor?.full_name || "Belum ditentukan"}
                        </div>
                        {s.attendance_code && (
                          <div className="flex items-center gap-2 text-emerald-600 bg-emerald-50 w-fit px-2 py-1 rounded-md">
                            <KeyRound className="w-4 h-4" />
                            Kode Presensi: <span className="font-black tracking-widest">{s.attendance_code}</span>
                          </div>
                        )}
                        {s.branch_id && (
                          <div className="flex items-center gap-2 text-indigo-600 bg-indigo-50 w-fit px-2 py-1 rounded-md mt-1">
                            <MapPin className="w-4 h-4" />
                            Cabang: <span className="font-bold">{branches.find(b => b.id === s.branch_id)?.name || "Unknown"}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-50 p-3 ml-2 border-t border-slate-100 mt-auto space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setRescheduleTarget(s)}
                          className="flex items-center justify-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-200 py-2 px-2.5 rounded-lg transition-colors"
                        >
                          <CalendarClock className="w-3.5 h-3.5" />
                          Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => setTransferTarget(s)}
                          className="flex items-center justify-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 py-2 px-2.5 rounded-lg transition-colors"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          Pindah Tutor
                        </button>
                      </div>
                      <button 
                        onClick={() => handleOpenSummary(s)}
                        className="w-full flex items-center justify-between text-sm font-bold text-blue-600 hover:text-blue-700 hover:bg-blue-50 p-2 rounded-lg transition-colors"
                      >
                        <span className="flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          {s.summary ? "Edit Ringkasan Pertemuan" : "Isi Ringkasan Pertemuan"}
                        </span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        isOpen={isSummaryModalOpen}
        onClose={() => setIsSummaryModalOpen(false)}
        title="Ringkasan Pertemuan"
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-blue-50 p-4 rounded-xl text-blue-800 text-sm">
            <p className="font-bold mb-1">Materi: {selectedSchedule?.title}</p>
            <p>Ringkasan ini akan dapat dilihat oleh semua siswa, baik yang hadir maupun yang tidak hadir. Berguna untuk catatan (*review*).</p>
          </div>
          
          <textarea
            value={summaryText}
            onChange={(e) => setSummaryText(e.target.value)}
            className="w-full h-48 p-4 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            placeholder="Ketik ringkasan kelas, catatan penting, atau PR di sini..."
          />
          
          <div className="flex justify-end gap-3 pt-2">
            <Button variant="secondary" onClick={() => setIsSummaryModalOpen(false)}>
              Batal
            </Button>
            <Button 
              onClick={handleSaveSummary} 
              disabled={isSavingSummary}
              className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
            >
              {isSavingSummary ? "Menyimpan..." : "Simpan Ringkasan"}
            </Button>
          </div>
        </div>
      </Modal>

      <RescheduleModal
        isOpen={!!rescheduleTarget}
        onClose={() => setRescheduleTarget(null)}
        schedule={rescheduleTarget}
        onSuccess={fetchData}
      />

      <TransferTutorModal
        isOpen={!!transferTarget}
        onClose={() => setTransferTarget(null)}
        schedule={transferTarget}
        tutors={tutors}
        canUnassign={true}
        onSuccess={() => fetchData()}
      />

    </div>
  );
}
