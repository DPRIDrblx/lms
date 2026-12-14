"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";
import { useParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  TUTORING_TOPICS,
  CURRICULUM_OPTIONS,
  filterLevelsByCurriculum,
  findTopicInCatalog,
  findSubtopicsForTopics,
  parseTopics,
  serializeTopics,
  searchTutoringCatalog,
} from "@/lib/tutoring-topics";
import { 
  ArrowLeft, Clock, Users, BookOpen, Save, CheckCircle2, 
  Camera, FileText, Loader2, KeyRound, Sparkles, MapPin, Star, Plus, Minus, Video,
  CalendarClock, ArrowLeftRight, Search, X, PenLine, Layers
} from "lucide-react";
import LiveInteractionsPanel from "@/components/tutor/LiveInteractionsPanel";
import AttendanceQRCode from "@/components/tutor/AttendanceQRCode";
import { RescheduleModal, TransferTutorModal } from "@/components/schedules/ScheduleActionModals";
import toast from "react-hot-toast";
import jsPDF from "jspdf";

export default function LessonWorkspacePage() {
  const { id } = useParams();
  const { profile } = useAuth();
  const supabase = createClient();
  const router = useRouter();

  const [schedule, setSchedule] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [attendances, setAttendances] = useState<Record<string, string>>({});
  const [studentStars, setStudentStars] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [closingAttendance, setClosingAttendance] = useState(false);
  const [timeLeft, setTimeLeft] = useState("");

  // Voting States
  const [votes, setVotes] = useState<any[]>([]);
  const [isTogglingVoting, setIsTogglingVoting] = useState(false);
  const [studentMoods, setStudentMoods] = useState<Record<string, string>>({});
  const [tutors, setTutors] = useState<any[]>([]);
  const [isRescheduleOpen, setIsRescheduleOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);

  useEffect(() => {
    if (!schedule) return;
    
    const updateCountdown = () => {
      const now = new Date().getTime();
      const schedTime = new Date(schedule.schedule_time).getTime();
      const diff = schedTime - now;

      if (diff <= 0) {
        setTimeLeft("Sedang Berlangsung");
        return;
      }

      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      let timeString = "";
      if (hours > 0) timeString += `${hours} Jam `;
      if (minutes > 0) timeString += `${minutes} Menit `;
      timeString += `${seconds} Detik Lagi!`;
      
      setTimeLeft(timeString);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [schedule]);

  // Lesson Plan States
  const [selectedCurriculum, setSelectedCurriculum] = useState<string>("Kurikulum Merdeka");
  const [topicSearchQuery, setTopicSearchQuery] = useState<string>("");
  const [isCustomTopicMode, setIsCustomTopicMode] = useState<boolean>(false);
  const [selectedLevel, setSelectedLevel] = useState<string>("");
  const [selectedSubject, setSelectedSubject] = useState<string>("");
  const [selectedTopic, setSelectedTopic] = useState<string>("");
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [selectedSubtopics, setSelectedSubtopics] = useState<string[]>([]);
  const [customTopic, setCustomTopic] = useState<string>("");
  const [customSubjectLabel, setCustomSubjectLabel] = useState<string>("");
  const [customSubtopics, setCustomSubtopics] = useState<string[]>([]);
  const [customSubtopicDraft, setCustomSubtopicDraft] = useState<string>("");
  const [learningObjectives, setLearningObjectives] = useState<string>("");
  const [learningMethods, setLearningMethods] = useState<string>("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  // Summary & Photos States
  const [meetingSummary, setMeetingSummary] = useState("");
  const [photoStartUrl, setPhotoStartUrl] = useState("");
  const [photoEndUrl, setPhotoEndUrl] = useState("");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [roomNumber, setRoomNumber] = useState("");

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const authHeaders: Record<string, string> = sessionData?.session?.access_token
        ? { Authorization: `Bearer ${sessionData.session.access_token}` }
        : {};
      const res = await fetch("/api/tutors", { headers: authHeaders });
      if (res.ok) {
        const list = await res.json();
        if (Array.isArray(list)) setTutors(list);
      }
    } catch {
      // ignore
    }
    const { data: sched } = await supabase
      .from("center_schedules")
      .select("*, classes(name), tutor:tutor_id(id, full_name, avatar_url), branch:branch_id(name), room:room_id(room_number)")
      .eq("id", id)
      .single();

    if (sched) {
      setSchedule(sched);
      const savedSubs = sched.subtopic
        ? sched.subtopic.split(",").map((s: string) => s.trim()).filter(Boolean)
        : [];
      const parsedTopics = parseTopics(sched.topic);
      setSelectedTopics(parsedTopics);

      const firstCatalogMatch =
        parsedTopics.map((t) => findTopicInCatalog(t)).find(Boolean) || null;
      const catalogSubGroups = findSubtopicsForTopics(parsedTopics);
      const allCatalogSubNames = new Set(
        catalogSubGroups.flatMap((g) => g.subtopics.map((s) => String(s)))
      );

      if (firstCatalogMatch) {
        setIsCustomTopicMode(false);
        if (firstCatalogMatch.curriculum) {
          setSelectedCurriculum(firstCatalogMatch.curriculum);
        }
        setSelectedLevel(firstCatalogMatch.level);
        setSelectedSubject(firstCatalogMatch.subject);
        setSelectedTopic(firstCatalogMatch.topic.name);
        setCustomTopic("");
        const presetMatches = savedSubs.filter((s: string) => allCatalogSubNames.has(s));
        const customExtras = savedSubs.filter((s: string) => !allCatalogSubNames.has(s));
        setSelectedSubtopics(presetMatches);
        setCustomSubtopics(customExtras);
      } else if (parsedTopics.length > 0) {
        setIsCustomTopicMode(true);
        setCustomTopic("");
        setCustomSubtopics(savedSubs);
        setSelectedLevel("");
        setSelectedSubject("");
        setSelectedTopic("");
        setSelectedSubtopics([]);
      } else {
        setIsCustomTopicMode(false);
        setSelectedTopic("");
        setSelectedSubtopics([]);
        setCustomSubtopics([]);
      }
      setLearningObjectives(sched.learning_objectives || "");
      setLearningMethods(sched.learning_methods || "");
      setMeetingSummary(sched.meeting_summary || "");
      setPhotoStartUrl(sched.photo_start_url || "");
      setPhotoEndUrl(sched.photo_end_url || "");
      setRoomNumber(sched.room_number || "");

      if (sched.target_class_ids && sched.target_class_ids.length > 0) {
        const { data: stds } = await supabase
          .from("profiles")
          .select("id, full_name")
          .in("class_id", sched.target_class_ids)
          .eq("role", "student")
          .order("full_name");
        
        if (stds) {
          setStudents(stds);
          
          // Fetch existing attendances
          const { data: attData } = await supabase
            .from("center_schedule_attendances")
            .select("student_id, status")
            .eq("schedule_id", sched.id);
            
          // Fetch excuses
          const { data: excData } = await supabase
            .from("excuse_status")
            .select("student_id")
            .eq("schedule_id", sched.id);
            
          const excMap: Record<string, boolean> = {};
          if (excData) excData.forEach((e: any) => excMap[e.student_id] = true);

          if (attData) {
            const attMap: Record<string, string> = {};
            attData.forEach((a: any) => { attMap[a.student_id] = a.status; });
            
            // For students without attendance record yet
            stds.forEach((s: any) => {
              if (excMap[s.id]) {
                attMap[s.id] = 'izin';
              } else if (!attMap[s.id]) {
                attMap[s.id] = 'absen'; // default
              }
            });
            setAttendances(attMap);
          } else {
            const attMap: Record<string, string> = {};
            stds.forEach((s: any) => {
              attMap[s.id] = excMap[s.id] ? 'izin' : 'absen';
            });
            setAttendances(attMap);
          }
          
          // Fetch stars
          const { data: starData } = await supabase
            .from("student_stars")
            .select("student_id, stars")
            .eq("schedule_id", sched.id);
            
          if (starData) {
            const starMap: Record<string, number> = {};
            starData.forEach((s: any) => starMap[s.student_id] = s.stars);
            setStudentStars(starMap);
          }
        }
      }
      
      // Fetch Votes if voting is active or completed
      if (sched.is_voting_active || sched.topic) {
        const { data: voteData } = await supabase
          .from("center_schedule_votes")
          .select("topic")
          .eq("schedule_id", sched.id);
          
        if (voteData) {
          setVotes(voteData);
        }
      }
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  // Polling for votes when voting is active
  useEffect(() => {
    if (!schedule?.is_voting_active) return;
    
    const interval = setInterval(async () => {
      const { data } = await supabase
        .from("center_schedule_votes")
        .select("topic")
        .eq("schedule_id", schedule.id);
      if (data) setVotes(data);
    }, 5000);
    
    return () => clearInterval(interval);
  }, [schedule?.is_voting_active, schedule?.id, supabase]);

  // Polling for attendances and excuses
  useEffect(() => {
    if (!schedule?.id) return;
    
    const interval = setInterval(async () => {
      const { data: attData } = await supabase
        .from("center_schedule_attendances")
        .select("student_id, status")
        .eq("schedule_id", schedule.id);
        
      const { data: excData } = await supabase
        .from("excuse_status")
        .select("student_id")
        .eq("schedule_id", schedule.id);
        
      const excMap: Record<string, boolean> = {};
      if (excData) excData.forEach((e: any) => excMap[e.student_id] = true);
      
      if (attData && attData.length > 0) {
        setAttendances(prev => {
          const newMap = { ...prev };
          attData.forEach((a: any) => { newMap[a.student_id] = a.status; });
          return newMap;
        });
      }
      
      if (excData && excData.length > 0) {
        setAttendances(prev => {
           const newMap = { ...prev };
           excData.forEach((e: any) => { 
             // Excuse overrides default if no explicit attendance yet
             if (!newMap[e.student_id]) newMap[e.student_id] = 'izin'; 
           });
           return newMap;
        });
      }

      // Poll Student Moods
      const { data: moodData } = await supabase
        .from('class_mood_meter')
        .select('student_id, mood, created_at')
        .eq('schedule_id', schedule.id)
        .order('created_at', { ascending: false });

      if (moodData && moodData.length > 0) {
        // Since we order by descending, the first one encountered per student is the latest
        setStudentMoods(prev => {
          const newMap = { ...prev };
          moodData.forEach((m: any) => {
            if (!newMap[m.student_id]) {
              newMap[m.student_id] = m.mood;
            }
          });
          return newMap;
        });
      }

      // Poll Student Stars (e.g. from CBT activities)
      const { data: starData } = await supabase
        .from("student_stars")
        .select("student_id, stars")
        .eq("schedule_id", schedule.id);
        
      if (starData && starData.length > 0) {
        setStudentStars(prev => {
          const newMap = { ...prev };
          starData.forEach((s: any) => {
             // Only update if it's different to avoid unnecessary re-renders
             if (newMap[s.student_id] !== s.stars) {
               newMap[s.student_id] = s.stars;
             }
          });
          return newMap;
        });
      }
    }, 5000);
    
    return () => clearInterval(interval);
  }, [schedule?.id, supabase]);

  const handleAttendanceChange = async (studentId: string, status: string) => {
    if (schedule?.is_attendance_closed) return;
    
    // Update local state first
    setAttendances(prev => ({ ...prev, [studentId]: status }));
    
    // Update DB immediately so polling doesn't overwrite it
    await supabase.from("center_schedule_attendances").upsert({
      schedule_id: schedule.id,
      student_id: studentId,
      status: status,
      created_at: new Date().toISOString()
    }, { onConflict: 'schedule_id, student_id' });
  };

  const handleGiveStar = async (studentId: string, starCount: number) => {
    if (schedule.status === 'completed') return;
    
    // Update local state first for immediate feedback
    setStudentStars(prev => ({ ...prev, [studentId]: starCount }));
    
    // Check if already exist
    const { data: existing } = await supabase
      .from("student_stars")
      .select("id")
      .eq("schedule_id", schedule.id)
      .eq("student_id", studentId)
      .single();
      
    if (existing) {
      await supabase.from("student_stars").update({ stars: starCount }).eq("id", existing.id);
    } else {
      await supabase.from("student_stars").insert({
        student_id: studentId,
        tutor_id: profile?.id,
        schedule_id: schedule.id,
        stars: starCount
      });
    }
    toast.success(`Diberikan ${starCount} bintang!`);
  };

  const handleCloseAttendance = async () => {
    if (!window.confirm("Yakin ingin menutup sesi presensi? Siswa tidak akan bisa izin lagi setelah ini.")) return;
    
    setClosingAttendance(true);
    const { error } = await supabase
      .from("center_schedules")
      .update({ is_attendance_closed: true })
      .eq("id", schedule.id);
      
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Sesi presensi ditutup!");
      setSchedule((prev: any) => ({ ...prev, is_attendance_closed: true }));
    }
    setClosingAttendance(false);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadingPhoto(true);
      const toastId = toast.loading("Mengunggah foto...");
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${schedule.id}_${type}_${Math.random()}.${fileExt}`;
        const filePath = `${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('class_documentation')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage.from('class_documentation').getPublicUrl(filePath);
        
        if (type === 'start') setPhotoStartUrl(data.publicUrl);
        else setPhotoEndUrl(data.publicUrl);
        
        toast.success("Foto berhasil diunggah!", { id: toastId });
      } catch (error: any) {
        toast.error(`Gagal mengunggah foto: ${error.message}`, { id: toastId });
      } finally {
        setUploadingPhoto(false);
      }
    }
  };

  const addTopicToList = (rawTopic: string, showToast = false) => {
    const clean = (rawTopic || "").trim();
    if (!clean || clean === "Lainnya") return;
    setSelectedTopics((prev) => {
      if (prev.some((t) => t.toLowerCase() === clean.toLowerCase())) {
        if (showToast) toast("Topik ini sudah ada di daftar.");
        return prev;
      }
      if (showToast) toast.success(`Topik "${clean}" ditambahkan!`);
      return [...prev, clean];
    });
  };

  const removeTopicFromList = (topicToRemove: string) => {
    setSelectedTopics((prev) => prev.filter((t) => t !== topicToRemove));
    if (selectedTopic === topicToRemove) setSelectedTopic("");
    if (customTopic.trim() === topicToRemove) setCustomTopic("");
  };

  const toggleCatalogSubtopic = (subName: string) => {
    setSelectedSubtopics((prev) =>
      prev.includes(subName) ? prev.filter((s) => s !== subName) : [...prev, subName]
    );
  };

  const effectiveTopicsList = Array.from(
    new Set([
      ...selectedTopics,
      ...(selectedTopic && selectedTopic !== "Lainnya" ? [selectedTopic] : []),
      ...(customTopic.trim() ? [customTopic.trim()] : []),
    ])
  );
  const effectiveTopic = serializeTopics(effectiveTopicsList) || "";

  const effectiveSubtopics = Array.from(
    new Set([
      ...selectedSubtopics.filter((s) => s && s !== "Lainnya"),
      ...customSubtopics.map((s) => s.trim()).filter(Boolean),
      ...(customSubtopicDraft.trim() ? [customSubtopicDraft.trim().replace(/,/g, "")] : []),
    ])
  );

  const effectiveSubject = selectedSubject || customSubjectLabel.trim() || "Umum";
  const effectiveLevel = selectedLevel || schedule?.classes?.name || "Umum";

  const addCustomSubtopic = () => {
    const clean = customSubtopicDraft.trim().replace(/,/g, "");
    if (!clean) return;
    if (!customSubtopics.includes(clean)) {
      setCustomSubtopics((prev) => [...prev, clean]);
    }
    setCustomSubtopicDraft("");
  };

  const removeCustomSubtopic = (sub: string) => {
    setCustomSubtopics((prev) => prev.filter((s) => s !== sub));
  };

  const generateAiPdf = async () => {
    const finalTopic = effectiveTopic || schedule?.topic;
    if (!finalTopic) {
      toast.error("Pilih atau isi topik pokok terlebih dahulu.");
      return;
    }
    
    setIsGeneratingAi(true);
    const toastId = toast.loading("AI sedang menyusun dan membuat PDF...");

    try {
      const res = await fetch("/api/ai/lesson-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jenjang: effectiveLevel,
          mapel: effectiveSubject,
          topik: finalTopic,
          subtopik: effectiveSubtopics.length > 0 ? effectiveSubtopics : (schedule.subtopic || ''),
          materiLainnya: customTopic,
          tujuanPembelajaran: learningObjectives,
          metodePembelajaran: learningMethods
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      // Generate PDF
      const doc = new jsPDF();
      
      const pageWidth = doc.internal.pageSize.width;
      const pageHeight = doc.internal.pageSize.height;

      // Header Background
      doc.setFillColor(37, 99, 235); // Blue-600
      doc.rect(0, 0, pageWidth, 40, "F");

      // Header Text - Title
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(20);
      doc.setFont("helvetica", "bold");
      doc.text("MODUL PEMBELAJARAN (AI)", 15, 25);
      
      // Header Text - Logo/Brand
      doc.setFontSize(14);
      doc.setFont("helvetica", "italic");
      doc.text("NIA Tutoring AKSES", pageWidth - 15, 25, { align: "right" });

      // Reset Text Color for body
      doc.setTextColor(50, 50, 50);

      // Metadata Section
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Informasi Kelas", 15, 55);
      
      doc.setFont("helvetica", "normal");
      doc.setFontSize(11);
      doc.text(`Kelas / Jenjang : ${schedule.classes?.name || 'Umum'} / ${effectiveLevel}`, 15, 63);
      doc.text(`Mata Pelajaran  : ${effectiveSubject}`, 15, 70);
      doc.text(`Topik Pokok     : ${finalTopic}`, 15, 77);
      
      doc.setDrawColor(200, 200, 200);
      doc.line(15, 83, pageWidth - 15, 83); // divider

      let cursorY = 95;

      const addSection = (title: string, content: string) => {
        if (cursorY > 260) { doc.addPage(); cursorY = 25; }
        
        // Section Title with background highlight
        doc.setFillColor(240, 245, 255); // very light blue
        doc.rect(15, cursorY - 6, pageWidth - 30, 10, "F");
        
        doc.setTextColor(37, 99, 235); // Blue-600
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.text(title.toUpperCase(), 18, cursorY + 1);
        cursorY += 12;
        
        doc.setTextColor(50, 50, 50);
        doc.setFont("helvetica", "normal");
        doc.setFontSize(11);
        
        // Remove markdown artifacts for cleaner PDF text
        const cleanContent = content.replace(/\*\*/g, "").replace(/\#/g, "");
        const lines = doc.splitTextToSize(cleanContent, pageWidth - 30);
        
        for (let i = 0; i < lines.length; i++) {
          if (cursorY > 275) { doc.addPage(); cursorY = 25; }
          doc.text(lines[i], 15, cursorY);
          cursorY += 6;
        }
        cursorY += 10;
      };

      addSection("1. Rencana Aktivitas Kelas", data.aktivitas);
      addSection("2. Dialog Kelas (Socratic Method)", data.dialog);
      addSection("3. Catatan Papan Tulis / Materi PPT", data.papan_tulis);

      // Add Watermark and Footer to all pages
      const pageCount = (doc as any).internal.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        // Watermark
        doc.setTextColor(240, 242, 245); // Very faint grey
        doc.setFontSize(60);
        doc.setFont("helvetica", "bold");
        doc.text("NIA TUTORING", pageWidth / 2, pageHeight / 2 + 20, { angle: 45, align: "center" });
        
        // Footer
        doc.setTextColor(150, 150, 150);
        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.text(`Dicetak otomatis oleh Sistem AI NIA Tutoring AKSES - Halaman ${i} dari ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: "center" });
      }

      doc.save(`Modul_NIA_${schedule.classes?.name || 'Umum'}_${effectiveSubject.replace(/ /g, "_")}.pdf`);
      toast.success("PDF Rencana Pembelajaran berhasil dibuat!", { id: toastId });
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    }
    setIsGeneratingAi(false);
  };

  const saveWorkspace = async () => {
    setSaving(true);
    const toastId = toast.loading("Menyimpan data kelas...");
    const savedTopicValue = effectiveTopic || null;
    const savedSubtopicValue = effectiveSubtopics.join(", ");
    try {
      // 1. Update schedule
      const { error: schedError } = await supabase
        .from("center_schedules")
        .update({
          topic: savedTopicValue,
          subtopic: savedSubtopicValue,
          learning_objectives: learningObjectives,
          learning_methods: learningMethods,
          meeting_summary: meetingSummary,
          photo_start_url: photoStartUrl,
          photo_end_url: photoEndUrl,
          room_number: roomNumber,
          status: 'ongoing'
        })
        .eq("id", schedule.id);

      if (schedError) throw schedError;

      setSchedule((prev: any) =>
        prev
          ? {
              ...prev,
              topic: savedTopicValue,
              subtopic: savedSubtopicValue,
              learning_objectives: learningObjectives,
              learning_methods: learningMethods,
              meeting_summary: meetingSummary,
              photo_start_url: photoStartUrl,
              photo_end_url: photoEndUrl,
              room_number: roomNumber,
              status: 'ongoing',
            }
          : prev
      );

      // 2. Upsert attendances
      const attendancePayload = students
        .filter(s => attendances[s.id]) // Only upsert if there's an explicit status
        .map(s => ({
          schedule_id: schedule.id,
          student_id: s.id,
          status: attendances[s.id],
          created_at: new Date().toISOString()
        }));

      if (attendancePayload.length > 0) {
        const { error: attError } = await supabase
          .from("center_schedule_attendances")
          .upsert(attendancePayload, { onConflict: 'schedule_id, student_id' });

        if (attError) throw attError;
      }

      toast.success("Workspace berhasil disimpan!", { id: toastId });
      
    } catch (err: any) {
      toast.error(err.message, { id: toastId });
    }
    setSaving(false);
  };

  const finishClass = async () => {
    if (!meetingSummary || !photoStartUrl || !photoEndUrl) {
      toast.error("Harap isi ringkasan pertemuan dan lengkapi foto awal & akhir sebelum menyelesaikan kelas.");
      return;
    }
    
    if (window.confirm("Selesaikan sesi kelas ini?")) {
      const toastId = toast.loading("Menyelesaikan kelas...");
      const { error } = await supabase
        .from("center_schedules")
        .update({ status: 'completed' })
        .eq("id", schedule.id);

      if (error) toast.error(error.message, { id: toastId });
      else {
        toast.success("Kelas berhasil diselesaikan!", { id: toastId });
        router.push("/tutor/schedules");
      }
    }
  };

  if (loading) return <div className="p-10 flex justify-center"><Loader2 className="w-8 h-8 animate-spin text-teal-500" /></div>;
  if (!schedule) return <div className="p-10 text-center">Jadwal tidak ditemukan</div>;

  const isCompleted = schedule.status === 'completed';
  
  const filteredLevels = filterLevelsByCurriculum(selectedCurriculum);
  const selectedLevelData =
    filteredLevels.find(l => l.level === selectedLevel) ||
    TUTORING_TOPICS.find(l => l.level === selectedLevel);
  const selectedSubjectData = selectedLevelData?.subjects.find(s => s.name === selectedSubject);
  const selectedTopicData = selectedSubjectData?.topics.find(t => t.name === selectedTopic);
  const catalogSearchResults = searchTutoringCatalog(topicSearchQuery, selectedCurriculum, 15);

  return (
    <div className="p-6 md:p-10 max-w-5xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <button onClick={() => router.push("/tutor/schedules")} className="w-10 h-10 bg-white rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 shrink-0">
            <ArrowLeft className="w-5 h-5 text-slate-600" />
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900">{schedule.title}</h1>
              {isCompleted && <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-bold rounded-lg">Selesai</span>}
              {schedule.is_rescheduled && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-amber-100 text-amber-800 text-xs font-bold rounded-lg">
                  <CalendarClock className="w-3.5 h-3.5" /> Dijadwalkan Ulang
                </span>
              )}
              {!isCompleted && timeLeft && (
                <span className={`px-3 py-1 text-xs font-bold rounded-lg animate-pulse ${
                  timeLeft === 'Sedang Berlangsung' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'
                }`}>
                  {timeLeft}
                </span>
              )}
            </div>
            <p className="text-slate-500 font-medium flex flex-wrap items-center gap-3 text-sm mt-2">
              <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {new Date(schedule.schedule_time).toLocaleString('id-ID')}</span>
              <span className="text-slate-300">•</span>
              <span className="flex items-center gap-1"><Users className="w-4 h-4" /> Kelas: {schedule.classes?.name || 'Umum'}</span>
              {schedule.branch && (
                <>
                  <span className="text-slate-300">•</span>
                  <span className="flex items-center gap-1 text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">
                    <MapPin className="w-4 h-4" /> 
                    Cabang {schedule.branch.name}
                    {schedule.room && ` - Ruang ${schedule.room.room_number}`}
                  </span>
                </>
              )}
            </p>
          </div>
        </div>
        {!isCompleted && (
          <div className="flex flex-wrap gap-2 shrink-0">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsRescheduleOpen(true)}
              className="border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 font-bold"
            >
              <CalendarClock className="w-4 h-4 mr-1.5" /> Reschedule
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsTransferOpen(true)}
              className="border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100 font-bold"
            >
              <ArrowLeftRight className="w-4 h-4 mr-1.5" /> Pindah Tutor
            </Button>
          </div>
        )}
      </div>

      <RescheduleModal
        isOpen={isRescheduleOpen}
        onClose={() => setIsRescheduleOpen(false)}
        schedule={schedule}
        onSuccess={fetchData}
      />

      <TransferTutorModal
        isOpen={isTransferOpen}
        onClose={() => setIsTransferOpen(false)}
        schedule={schedule}
        tutors={tutors}
        canUnassign={true}
        onSuccess={(newTutorId) => {
          if (newTutorId !== profile?.id) {
            router.push("/tutor/schedules");
          } else {
            fetchData();
          }
        }}
      />

      {schedule.is_online && (
        <div className="bg-indigo-900 rounded-2xl p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border border-indigo-700 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
          <div className="relative z-10 flex items-center gap-4 text-center md:text-left flex-col md:flex-row">
            <div className="w-12 h-12 bg-indigo-500 rounded-xl flex items-center justify-center border border-indigo-400 shrink-0">
              <Video className="w-6 h-6 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-black">NIA Tutoring Online</h2>
              <p className="text-indigo-200 text-sm font-medium">Jadwal ini diatur sebagai Kelas Online interaktif.</p>
            </div>
          </div>
          <Button 
            onClick={async () => {
              if (schedule.status !== 'ongoing') {
                const toastId = toast.loading("Memulai sesi...");
                await supabase.from("center_schedules").update({ status: 'ongoing' }).eq("id", schedule.id);
                toast.success("Sesi dimulai!", { id: toastId });
              }
              router.push(`/tutor/schedules/${schedule.id}/online`);
            }}
            className="relative z-10 bg-emerald-500 hover:bg-emerald-600 text-white font-bold h-12 px-6 rounded-xl shadow-lg w-full md:w-auto"
          >
            Masuk Panggung Virtual
          </Button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Column */}
        <div className="md:col-span-2 space-y-6">
          {/* Lesson Plan */}
          <Card className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-indigo-500" /> Rencana Pembelajaran
              </h2>

              {/* Mode Switcher: Bank Kurikulum vs Input Sendiri */}
              {!isCompleted && (
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsCustomTopicMode(false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      !isCustomTopicMode
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" /> Bank Kurikulum
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsCustomTopicMode(true);
                      if (selectedSubtopics.length > 0) {
                        setCustomSubtopics((prev) =>
                          Array.from(new Set([...prev, ...selectedSubtopics.filter((s) => s && s !== "Lainnya")]))
                        );
                      }
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                      isCustomTopicMode
                        ? "bg-white text-indigo-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <PenLine className="w-3.5 h-3.5" /> Input Sendiri
                  </button>
                </div>
              )}
            </div>

            {/* Daftar Topik Terpilih (Multi-Topic) */}
            <div className="mb-4 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-600" />
                  Daftar Topik yang Akan Diajarkan ({selectedTopics.length})
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  Bisa pilih lebih dari 1 topik
                </span>
              </div>
              {selectedTopics.length === 0 ? (
                <p className="text-xs text-slate-400 italic">
                  Belum ada topik ditambahkan. Pilih topik dari Bank Kurikulum di bawah atau tambah topik sendiri — ulangi untuk menambah topik ke-2, ke-3, dst.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {selectedTopics.map((topicName, idx) => (
                    <span
                      key={`${topicName}_${idx}`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-slate-800 text-xs font-bold shadow-xs"
                    >
                      <span className="w-4 h-4 rounded bg-indigo-600 text-white text-[10px] font-black flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span>{topicName}</span>
                      {!isCompleted && (
                        <button
                          type="button"
                          onClick={() => removeTopicFromList(topicName)}
                          className="text-slate-400 hover:text-rose-600 ml-0.5"
                          title="Hapus topik ini"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {!isCustomTopicMode ? (
              <div className="space-y-4">
                {/* Filter Kurikulum + Quick Search */}
                {!isCompleted && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 bg-indigo-50/50 border border-indigo-100 rounded-xl">
                    <div>
                      <label className="text-[11px] font-bold text-indigo-900 mb-1 block">
                        Filter Kurikulum / Program
                      </label>
                      <select
                        className="w-full px-3 py-2 bg-white border border-indigo-200 rounded-lg text-sm font-medium text-slate-800"
                        value={selectedCurriculum}
                        onChange={(e) => {
                          setSelectedCurriculum(e.target.value);
                          setSelectedLevel("");
                          setSelectedSubject("");
                          setSelectedTopic("");
                        }}
                      >
                        {CURRICULUM_OPTIONS.map((curr) => (
                          <option key={curr} value={curr}>
                            {curr}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="relative">
                      <label className="text-[11px] font-bold text-indigo-900 mb-1 block">
                        Cari Cepat Topik / Subtopik / Mapel
                      </label>
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={topicSearchQuery}
                          onChange={(e) => setTopicSearchQuery(e.target.value)}
                          placeholder="Ketik: Turunan, IGCSE, UTBK, Tajwid..."
                          className="w-full pl-9 pr-8 py-2 bg-white border border-indigo-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500"
                        />
                        {topicSearchQuery && (
                          <button
                            type="button"
                            onClick={() => setTopicSearchQuery("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      {topicSearchQuery.trim() && (
                        <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-xl max-h-64 overflow-y-auto z-30 divide-y divide-slate-100">
                          {catalogSearchResults.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-500">
                              Tidak ditemukan.{" "}
                              <button
                                type="button"
                                onClick={() => {
                                  setIsCustomTopicMode(true);
                                  setCustomTopic(topicSearchQuery.trim());
                                  setTopicSearchQuery("");
                                }}
                                className="text-indigo-600 font-bold underline ml-1"
                              >
                                Gunakan sebagai Topik Sendiri
                              </button>
                            </div>
                          ) : (
                            catalogSearchResults.map((res, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => {
                                  setSelectedCurriculum(res.curriculum || "Kurikulum Merdeka");
                                  setSelectedLevel(res.level);
                                  setSelectedSubject(res.subject);
                                  setSelectedTopic(res.topic.name);
                                  addTopicToList(res.topic.name, true);
                                  if (res.matchedSubtopic) {
                                    setSelectedSubtopics((prev) =>
                                      prev.includes(res.matchedSubtopic!)
                                        ? prev
                                        : [...prev, res.matchedSubtopic!]
                                    );
                                  }
                                  setTopicSearchQuery("");
                                }}
                                className="w-full text-left px-3.5 py-2.5 hover:bg-indigo-50 transition-colors"
                              >
                                <p className="text-xs font-bold text-slate-900">
                                  {res.topic.name}
                                </p>
                                <p className="text-[11px] text-slate-500 mt-0.5">
                                  {res.level} • {res.subject}
                                  {res.matchedSubtopic ? ` • Sub: ${res.matchedSubtopic}` : ""}
                                </p>
                              </button>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Jenjang / Program Kurikulum</label>
                    <select 
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                      value={selectedLevel} onChange={e => { setSelectedLevel(e.target.value); setSelectedSubject(""); setSelectedTopic(""); setCustomTopic(""); }}
                      disabled={isCompleted}
                    >
                      <option value="">-- Pilih Jenjang / Kurikulum --</option>
                      {filteredLevels.map(l => <option key={l.level} value={l.level}>{l.level}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-500 mb-1 block">Mata Pelajaran</label>
                    <select 
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                      value={selectedSubject} onChange={e => { setSelectedSubject(e.target.value); setSelectedTopic(""); setCustomTopic(""); }}
                      disabled={!selectedLevel || isCompleted}
                    >
                      <option value="">-- Pilih Mapel --</option>
                      {selectedLevelData?.subjects.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                  <div className="md:col-span-2">
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-500 block">Topik Pokok</label>
                      {selectedSubjectData && (
                        <span className="text-[11px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                          {selectedSubjectData.topics.length} topik tersedia
                        </span>
                      )}
                    </div>
                    {!schedule.topic && schedule.is_voting_active ? (
                      <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2 text-blue-700 font-bold">
                            <Users className="w-5 h-5" /> Voting Topik Sedang Berlangsung...
                          </div>
                          <span className="text-xs bg-blue-600 text-white px-2 py-1 rounded font-bold animate-pulse">LIVE</span>
                        </div>
                        <p className="text-sm text-blue-600 font-medium">Mapel: {schedule.voting_subject} ({schedule.voting_level})</p>
                        
                        <div className="space-y-2 max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
                          {Object.entries(
                            votes.reduce((acc, v) => ({ ...acc, [v.topic]: (acc[v.topic] || 0) + 1 }), {} as Record<string, number>)
                          ).sort(([,a], [,b]) => (b as number) - (a as number)).map(([topic, count], idx) => (
                            <div key={idx} className="bg-white p-3 rounded-lg border border-blue-100 flex items-center justify-between shadow-sm">
                              <span className="font-bold text-slate-800 text-sm truncate pr-2">{topic}</span>
                              <span className="shrink-0 bg-blue-100 text-blue-700 font-black px-3 py-1 rounded-full text-sm">{count as number} Suara</span>
                            </div>
                          ))}
                          {votes.length === 0 && (
                            <p className="text-center text-sm text-blue-400 py-4 italic">Belum ada siswa yang memilih.</p>
                          )}
                        </div>
                        
                        <Button 
                          onClick={async () => {
                            setIsTogglingVoting(true);
                            const counts = votes.reduce((acc, v) => ({ ...acc, [v.topic]: (acc[v.topic] || 0) + 1 }), {} as Record<string, number>);
                            let winner = "";
                            let maxVotes = 0;
                            Object.entries(counts).forEach(([t, c]) => {
                              if ((c as number) > maxVotes) {
                                maxVotes = c as number;
                                winner = t;
                              }
                            });
                            
                            const updates: any = { is_voting_active: false };
                            if (winner) updates.topic = winner;

                            const { error } = await supabase.from('center_schedules').update(updates).eq('id', schedule.id);
                            if (!error) {
                              toast.success(winner ? `Voting ditutup! Topik terpilih: ${winner}` : "Voting ditutup tanpa pemenang.");
                              setSchedule({ ...schedule, ...updates });
                              setSelectedTopic(winner);
                              if (winner) addTopicToList(winner);
                            } else {
                              toast.error("Gagal menutup voting.");
                            }
                            setIsTogglingVoting(false);
                          }}
                          disabled={isTogglingVoting}
                          className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                        >
                          {isTogglingVoting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                          Tutup Voting & Terapkan Topik Pemenang
                        </Button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <select 
                          className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                          value={selectedTopic}
                          onChange={e => {
                            const val = e.target.value;
                            setSelectedTopic(val);
                            setCustomTopic("");
                            if (val && val !== "Lainnya") {
                              addTopicToList(val, true);
                            }
                          }}
                          disabled={!selectedSubject || isCompleted}
                        >
                          <option value="">-- Pilih / Tambah Topik --</option>
                          {selectedSubjectData?.topics.map(t => (
                            <option key={t.name} value={t.name}>
                              {selectedTopics.includes(t.name) ? `✓ ${t.name}` : t.name}
                            </option>
                          ))}
                          <option value="Lainnya">Lainnya (Ketik Topik Sendiri)...</option>
                        </select>
                        {selectedTopic && selectedTopic !== "Lainnya" && !isCompleted && (
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => addTopicToList(selectedTopic, true)}
                            className="border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 shrink-0 font-bold"
                            title="Tambahkan topik terpilih ke daftar"
                          >
                            <Plus className="w-4 h-4 mr-1" /> Tambah
                          </Button>
                        )}
                        {!schedule.topic && selectedSubject && selectedLevel && !isCompleted && (
                          <Button
                            onClick={async () => {
                              setIsTogglingVoting(true);
                              const { error } = await supabase.from('center_schedules').update({
                                is_voting_active: true,
                                voting_subject: selectedSubject,
                                voting_level: selectedLevel
                              }).eq('id', schedule.id);
                              if (!error) {
                                toast.success("Sesi voting topik berhasil dibuka!");
                                setSchedule({ ...schedule, is_voting_active: true, voting_subject: selectedSubject, voting_level: selectedLevel });
                              } else {
                                toast.error("Gagal membuka voting.");
                              }
                              setIsTogglingVoting(false);
                            }}
                            disabled={isTogglingVoting}
                            variant="secondary"
                            className="border-blue-200 text-blue-600 hover:bg-blue-50 shrink-0"
                            title="Buka Voting Topik ke Siswa"
                          >
                            {isTogglingVoting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Users className="w-4 h-4 mr-2" />}
                            Mulai Voting
                          </Button>
                        )}
                      </div>
                    )}
                  </div>
                  
                  {/* Dynamic Subtopics from Catalog (supports multiple selected topics!) */}
                  {(() => {
                    const topicNamesForSubtopics = Array.from(
                      new Set([
                        ...selectedTopics,
                        ...(selectedTopic && selectedTopic !== "Lainnya" ? [selectedTopic] : []),
                      ])
                    );
                    const catalogSubGroups = findSubtopicsForTopics(topicNamesForSubtopics);
                    if (catalogSubGroups.length === 0) return null;

                    return (
                      <div className="md:col-span-2 p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-xs font-bold text-slate-600 block">
                            Subtopik dari Kurikulum (Klik untuk pilih / batal)
                          </label>
                          <span className="text-[11px] font-bold text-indigo-600">
                            {selectedSubtopics.length} subtopik dipilih
                          </span>
                        </div>
                        <div className="space-y-3">
                          {catalogSubGroups.map((grp) => (
                            <div key={grp.topicName} className="space-y-1.5">
                              {catalogSubGroups.length > 1 && (
                                <p className="text-[11px] font-black text-indigo-800 uppercase tracking-wider">
                                  {grp.topicName}
                                </p>
                              )}
                              <div className="flex flex-wrap gap-1.5">
                                {grp.subtopics.map((sub) => {
                                  const subName = String(sub);
                                  const active = selectedSubtopics.includes(subName);
                                  return (
                                    <button
                                      key={`${grp.topicName}::${subName}`}
                                      type="button"
                                      disabled={isCompleted}
                                      onClick={() => toggleCatalogSubtopic(subName)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all text-left ${
                                        active
                                          ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                          : "bg-white text-slate-700 border-slate-200 hover:border-indigo-300"
                                      }`}
                                    >
                                      {active ? "✓ " : "+ "}
                                      {subName}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })()}

                  {/* Extra Custom Subtopics (available even when selecting from catalog!) */}
                  {(effectiveTopicsList.length > 0 || customSubtopics.length > 0) && (
                    <div className="md:col-span-2 p-4 bg-amber-50/60 rounded-xl border border-amber-200 space-y-2.5">
                      <label className="text-xs font-bold text-amber-900 block">
                        Tambah Subtopik Sendiri / Kustom (Opsional — tampil di layar siswa)
                      </label>
                      {!isCompleted && (
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={customSubtopicDraft}
                            onChange={(e) => setCustomSubtopicDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                e.preventDefault();
                                addCustomSubtopic();
                              }
                            }}
                            placeholder="Ketik subtopik tambahan lalu tekan Enter atau klik Tambah..."
                            className="flex-1 px-3 py-2 bg-white border border-amber-200 rounded-lg text-sm focus:outline-none focus:border-amber-500"
                          />
                          <Button
                            type="button"
                            size="sm"
                            onClick={addCustomSubtopic}
                            disabled={!customSubtopicDraft.trim()}
                            className="bg-amber-500 hover:bg-amber-600 text-white font-bold shrink-0"
                          >
                            <Plus className="w-4 h-4 mr-1" /> Tambah
                          </Button>
                        </div>
                      )}
                      {customSubtopics.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {customSubtopics.map((sub) => (
                            <span
                              key={sub}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-amber-300 text-amber-900 text-xs font-bold shadow-xs"
                            >
                              {sub}
                              {!isCompleted && (
                                <button
                                  type="button"
                                  onClick={() => removeCustomSubtopic(sub)}
                                  className="text-amber-500 hover:text-red-600"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Custom Topic Input when selecting Lainnya */}
                {selectedTopic === 'Lainnya' && (
                  <div className="mt-2">
                    <label className="text-xs font-bold text-slate-500 mb-1 block flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-orange-500" /> Judul Topik Khusus (Tampil di Siswa)
                    </label>
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        value={customTopic}
                        onChange={e => setCustomTopic(e.target.value)}
                        onKeyDown={e => {
                          if (e.key === "Enter" && customTopic.trim()) {
                            e.preventDefault();
                            addTopicToList(customTopic, true);
                            setCustomTopic("");
                          }
                        }}
                        placeholder="Ketik topik pokok khusus lalu klik Tambah..."
                        className="flex-1 px-3 py-2 bg-orange-50 border border-orange-200 rounded-lg text-sm focus:outline-none focus:border-orange-500"
                        disabled={isCompleted}
                      />
                      <Button
                        type="button"
                        size="sm"
                        disabled={!customTopic.trim() || isCompleted}
                        onClick={() => {
                          addTopicToList(customTopic, true);
                          setCustomTopic("");
                        }}
                        className="bg-orange-500 hover:bg-orange-600 text-white font-bold shrink-0"
                      >
                        <Plus className="w-4 h-4 mr-1" /> Tambah Topik
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* CUSTOM TOPIC & SUBTOPICS INPUT MODE */
              <div className="space-y-4 p-4 rounded-2xl bg-indigo-50/40 border border-indigo-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-indigo-950 mb-1 block">
                      Tambah Topik Pokok Sendiri (Bisa lebih dari 1 topik) <span className="text-red-500">*</span>
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customTopic}
                        onChange={(e) => setCustomTopic(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && customTopic.trim()) {
                            e.preventDefault();
                            addTopicToList(customTopic, true);
                            setCustomTopic("");
                          }
                        }}
                        placeholder="Contoh: Bedah Soal PAS Matematika — tekan Enter atau + Tambah Topik"
                        className="flex-1 px-3.5 py-2.5 bg-white border border-indigo-200 rounded-xl text-sm font-medium focus:outline-none focus:border-indigo-500"
                        disabled={isCompleted}
                      />
                      {!isCompleted && (
                        <Button
                          type="button"
                          onClick={() => {
                            addTopicToList(customTopic, true);
                            setCustomTopic("");
                          }}
                          disabled={!customTopic.trim()}
                          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0"
                        >
                          <Plus className="w-4 h-4 mr-1" /> Tambah Topik
                        </Button>
                      )}
                    </div>
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-bold text-slate-600 mb-1 block">
                      Mata Pelajaran / Kurikulum (Opsional — untuk konteks AI RPP & CBT)
                    </label>
                    <input
                      type="text"
                      value={customSubjectLabel}
                      onChange={(e) => setCustomSubjectLabel(e.target.value)}
                      placeholder="Contoh: Matematika Peminatan / Cambridge IGCSE / Persiapan UTBK"
                      className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                      disabled={isCompleted}
                    />
                  </div>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-bold text-indigo-950 block">
                    Subtopik yang Akan Diajarkan (Bisa tambah lebih dari satu)
                  </label>
                  {!isCompleted && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={customSubtopicDraft}
                        onChange={(e) => setCustomSubtopicDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCustomSubtopic();
                          }
                        }}
                        placeholder="Ketik subtopik lalu tekan Enter atau klik + Tambah..."
                        className="flex-1 px-3.5 py-2 bg-white border border-indigo-200 rounded-xl text-sm focus:outline-none focus:border-indigo-500"
                      />
                      <Button
                        type="button"
                        onClick={addCustomSubtopic}
                        disabled={!customSubtopicDraft.trim()}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold shrink-0"
                      >
                        <Plus className="w-4 h-4 mr-1" /> Tambah
                      </Button>
                    </div>
                  )}
                  {customSubtopics.length === 0 ? (
                    <p className="text-xs text-slate-500 italic">
                      Belum ada subtopik ditambahkan. Tambahkan satu per satu di atas.
                    </p>
                  ) : (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {customSubtopics.map((sub, i) => (
                        <span
                          key={`${sub}_${i}`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-indigo-200 text-indigo-900 text-xs font-bold shadow-xs"
                        >
                          <span className="text-indigo-400">#{i + 1}</span>
                          {sub}
                          {!isCompleted && (
                            <button
                              type="button"
                              onClick={() => removeCustomSubtopic(sub)}
                              className="text-slate-400 hover:text-red-600 ml-0.5"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
            
            <div className="mt-4 space-y-4 pt-4 border-t border-slate-100">
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">Tujuan Pembelajaran</label>
                <textarea 
                  value={learningObjectives}
                  onChange={e => setLearningObjectives(e.target.value)}
                  placeholder="Contoh: Siswa dapat menghitung luas bangun datar kompleks..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm resize-none h-20"
                  disabled={isCompleted}
                />
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Nomor Room / Ruangan</label>
                  <input 
                    type="text"
                    value={roomNumber}
                    onChange={e => setRoomNumber(e.target.value)}
                    placeholder="Contoh: Room 204"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    disabled={isCompleted}
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-500 mb-1 block">Metode Pembelajaran (Opsional)</label>
                  <input 
                    type="text"
                    value={learningMethods}
                    onChange={e => setLearningMethods(e.target.value)}
                    placeholder="Contoh: Diskusi Kelompok, Ceramah & Latihan Soal..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm"
                    disabled={isCompleted}
                  />
                </div>
              </div>
            </div>

            <div className="mt-6 flex justify-end items-center border-t border-slate-100 pt-4">
              <div className="mr-4 text-xs text-slate-400 italic">
                Rencana ini akan dikirim & disimpan di sistem Student Advisor.
              </div>
              <div className="flex gap-2">
                <Button onClick={generateAiPdf} disabled={isGeneratingAi || (!effectiveTopic && !schedule?.topic)} variant="secondary" className="gap-2 border-indigo-200 text-indigo-700 hover:bg-indigo-50 border bg-white">
                  {isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                  Unduh Modul (PDF)
                </Button>
                <Button onClick={saveWorkspace} disabled={saving || isCompleted || isGeneratingAi} className="gap-2 bg-indigo-600 hover:bg-indigo-700">
                  {saving || isGeneratingAi ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {isGeneratingAi ? 'Menyusun Modul...' : 'Simpan Rencana & Kirim ke Student Advisor'}
                </Button>
              </div>
            </div>

            {(effectiveTopic || schedule.topic) && (
              <div className="mt-4 p-3.5 bg-indigo-50 border border-indigo-100 rounded-xl text-sm text-indigo-800 space-y-1.5">
                <p>
                  <span className="font-bold">Pratinjau Tampil di Siswa — Topik:</span>{" "}
                  {effectiveTopic || schedule.topic}
                </p>
                {(effectiveSubtopics.length > 0 || schedule.subtopic) && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-bold text-indigo-600">Subtopik:</span>
                    {(effectiveSubtopics.length > 0
                      ? effectiveSubtopics
                      : String(schedule.subtopic).split(",").map(s => s.trim()).filter(Boolean)
                    ).map((st, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 bg-white border border-indigo-200 rounded-full text-xs font-bold text-indigo-700"
                      >
                        {st}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Card>

          {/* Student Attendance */}
          <div className="transition-opacity">
            <Card className="p-6 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Users className="w-5 h-5 text-orange-500" /> Absensi Siswa
                </h2>
              <div className="flex items-center gap-3">
                {schedule.is_attendance_closed && (
                  <span className="text-xs font-bold bg-red-100 text-red-700 px-2 py-1 rounded">Ditutup</span>
                )}
                <AttendanceQRCode scheduleId={schedule.id} />
              </div>
            </div>
            
            {students.filter(s => ['hadir', 'izin'].includes(attendances[s.id])).length === 0 ? (
              <p className="text-slate-500 text-sm italic">Belum ada siswa yang mengisi absensi.</p>
            ) : (
              <div className="space-y-2">
                {students.filter(s => ['hadir', 'izin'].includes(attendances[s.id])).map(student => (
                  <div key={student.id} className="flex items-center justify-between p-3 border border-slate-100 rounded-xl hover:bg-slate-50 flex-wrap gap-2">
                    <div 
                      className="flex-1 min-w-[150px] cursor-pointer hover:bg-slate-100 p-2 rounded-lg transition-colors"
                      onClick={() => {
                        if (attendances[student.id] === 'hadir' && !isCompleted) {
                          handleGiveStar(student.id, (studentStars[student.id] || 0) + 1);
                        }
                      }}
                      title="Klik untuk tambah bintang"
                    >
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 text-sm">{student.full_name}</p>
                        {studentMoods[student.id] && (
                          <span className="text-sm animate-in zoom-in" title="Mood Saat Ini">
                            {studentMoods[student.id] === 'paham' ? '💡' : studentMoods[student.id] === 'bingung' ? '🤔' : '🐢'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{student.nis || 'NIS -'}</p>
                    </div>
                    
                    <div className="flex items-center gap-3 bg-yellow-50 px-3 py-1.5 rounded-xl mr-2 border border-yellow-100">
                      <div className="flex items-center gap-1.5 font-black text-yellow-600 min-w-[3rem] justify-center">
                        <Star className="w-5 h-5 fill-yellow-400 text-yellow-500 drop-shadow-sm" />
                        <span className="text-lg">{studentStars[student.id] || 0}</span>
                      </div>
                      
                      <div className="flex items-center gap-1 border-l border-yellow-200 pl-3">
                        <button 
                          onClick={() => handleGiveStar(student.id, Math.max(0, (studentStars[student.id] || 0) - 1))}
                          disabled={isCompleted || attendances[student.id] !== 'hadir' || (studentStars[student.id] || 0) === 0}
                          className="p-1.5 rounded-lg transition-all bg-yellow-100 hover:bg-yellow-200 text-yellow-700 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => handleGiveStar(student.id, (studentStars[student.id] || 0) + 1)}
                          disabled={isCompleted || attendances[student.id] !== 'hadir'}
                          title={attendances[student.id] === 'hadir' ? "Tambah Bintang Keaktifan" : "Bintang hanya untuk siswa yang Hadir"}
                          className="p-1.5 rounded-lg transition-all bg-yellow-400 hover:bg-yellow-500 text-white shadow-sm hover:scale-105 active:scale-95 disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed disabled:hover:scale-100"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="flex gap-1">
                      {['hadir', 'sakit', 'izin', 'absen'].map(status => (
                        <button
                          key={status}
                          disabled={isCompleted || schedule.is_attendance_closed}
                          onClick={() => handleAttendanceChange(student.id, status)}
                          className={`px-3 py-1 text-xs font-bold rounded-lg capitalize transition-colors ${
                            attendances[student.id] === status
                              ? status === 'hadir' ? 'bg-green-100 text-green-700' :
                                status === 'sakit' ? 'bg-amber-100 text-amber-700' :
                                status === 'izin' ? 'bg-blue-100 text-blue-700' :
                                'bg-red-100 text-red-700'
                              : 'bg-white border border-slate-200 text-slate-500 hover:bg-slate-50'
                          }`}
                        >
                          {status}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
            
            {!isCompleted && !schedule.is_attendance_closed && students.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100">
                <Button 
                  onClick={handleCloseAttendance}
                  disabled={closingAttendance}
                  variant="secondary"
                  className="w-full border-red-200 text-red-600 hover:bg-red-50"
                >
                  {closingAttendance ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <KeyRound className="w-4 h-4 mr-2" />}
                  Tutup Sesi Presensi & Izin
                </Button>
                <p className="text-center text-xs text-slate-400 mt-2">Setelah ditutup, siswa tidak bisa mengisi presensi lagi di aplikasi mereka.</p>
              </div>
            )}
            </Card>
            
            {/* Live Interactions Panel */}
            {!isCompleted && (
              <LiveInteractionsPanel 
                scheduleId={id as string}
                tutorId={profile?.id || ""}
                topic={effectiveTopic}
                subtopics={effectiveSubtopics}
                subject={effectiveSubject}
                level={effectiveLevel}
              />
            )}
          </div>
        </div>

        {/* Right Column: Documentation & Finish */}
        <div className="space-y-6 transition-opacity">
          <Card className="p-6 relative overflow-hidden">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Camera className="w-5 h-5 text-teal-500" /> Dokumentasi
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">Foto Awal Kelas</label>
                {photoStartUrl ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 h-32">
                    <img src={photoStartUrl} alt="Awal Kelas" className="w-full h-full object-cover" />
                    {!isCompleted && (
                      <button onClick={() => setPhotoStartUrl("")} className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">Ganti</button>
                    )}
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <Camera className="w-6 h-6 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-500">Upload Foto Awal</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handlePhotoUpload(e, 'start')} />
                  </label>
                )}
              </div>
              <div>
                <label className="text-xs font-bold text-slate-500 mb-1 block">Foto Akhir Kelas</label>
                {photoEndUrl ? (
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 h-32">
                    <img src={photoEndUrl} alt="Akhir Kelas" className="w-full h-full object-cover" />
                    {!isCompleted && (
                      <button onClick={() => setPhotoEndUrl("")} className="absolute top-2 right-2 bg-red-500 text-white text-xs px-2 py-1 rounded">Ganti</button>
                    )}
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center h-32 border-2 border-dashed border-slate-200 rounded-lg cursor-pointer hover:bg-slate-50">
                    <Camera className="w-6 h-6 text-slate-400 mb-2" />
                    <span className="text-xs font-bold text-slate-500">Upload Foto Akhir</span>
                    <input type="file" accept="image/*" capture="environment" className="hidden" onChange={e => handlePhotoUpload(e, 'end')} />
                  </label>
                )}
              </div>
            </div>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-amber-500" /> Ringkasan
            </h2>
            <textarea
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:border-teal-500 min-h-[120px] text-sm"
              placeholder="Tulis ringkasan kemajuan belajar hari ini..."
              value={meetingSummary}
              onChange={e => setMeetingSummary(e.target.value)}
              disabled={isCompleted}
            ></textarea>
          </Card>

          {!isCompleted && (
            <div className="space-y-3">
              <Button 
                onClick={saveWorkspace}
                disabled={saving || uploadingPhoto}
                className="w-full bg-teal-500 hover:bg-teal-600 text-white"
              >
                <Save className="w-4 h-4 mr-2" /> {saving ? 'Menyimpan...' : 'Simpan Sementara'}
              </Button>
              <Button 
                onClick={finishClass}
                disabled={saving || isCompleted || uploadingPhoto}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" /> Selesaikan Kelas
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
