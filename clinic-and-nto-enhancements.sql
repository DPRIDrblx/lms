-- ============================================================
-- Migration: Klinik Tutor Online (NTO), Klinik Publik, Operator Creation & Tutor NTO Status
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tambah kolom ketersediaan NTO pada tabel profiles (untuk Tutor)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_nto_available BOOLEAN DEFAULT false;

-- 2. Perluas tabel tutor_clinics
ALTER TABLE public.tutor_clinics
  ALTER COLUMN student_id DROP NOT NULL;

ALTER TABLE public.tutor_clinics
  ADD COLUMN IF NOT EXISTS is_online BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS max_participants INTEGER DEFAULT 5,
  ADD COLUMN IF NOT EXISTS banner_url TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS created_by_role TEXT DEFAULT 'student',
  ADD COLUMN IF NOT EXISTS online_session_state TEXT DEFAULT 'waiting';

-- 3. Tabel peserta Klinik Tutor (untuk Klinik Publik / Multi-peserta)
CREATE TABLE IF NOT EXISTS public.tutor_clinic_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES public.tutor_clinics(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (clinic_id, student_id)
);

ALTER TABLE public.tutor_clinic_participants ENABLE ROW LEVEL SECURITY;

-- Policy SELECT participants
DROP POLICY IF EXISTS "Clinic participants viewable by involved users" ON public.tutor_clinic_participants;
CREATE POLICY "Clinic participants viewable by involved users" ON public.tutor_clinic_participants
  FOR SELECT
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.tutor_clinics c
      WHERE c.id = clinic_id
        AND (c.is_public = true OR c.student_id = auth.uid() OR c.tutor_id = auth.uid())
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

-- Policy INSERT participants (siswa daftar ke klinik publik / operator tambahkan)
DROP POLICY IF EXISTS "Students can join public clinics" ON public.tutor_clinic_participants;
CREATE POLICY "Students can join public clinics" ON public.tutor_clinic_participants
  FOR INSERT
  WITH CHECK (
    (
      auth.uid() = student_id
      AND EXISTS (
        SELECT 1 FROM public.tutor_clinics c
        WHERE c.id = clinic_id
          AND c.is_public = true
          AND c.status IN ('pending', 'approved')
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

-- Policy UPDATE participants (untuk isi rating peserta)
DROP POLICY IF EXISTS "Students can update own clinic participation" ON public.tutor_clinic_participants;
CREATE POLICY "Students can update own clinic participation" ON public.tutor_clinic_participants
  FOR UPDATE
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  )
  WITH CHECK (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

-- Policy DELETE participants (batalkan pendaftaran / hapus oleh operator)
DROP POLICY IF EXISTS "Students can leave clinic or operators delete" ON public.tutor_clinic_participants;
CREATE POLICY "Students can leave clinic or operators delete" ON public.tutor_clinic_participants
  FOR DELETE
  USING (
    auth.uid() = student_id
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

-- 4. Perbarui Policy RLS pada tutor_clinics
DROP POLICY IF EXISTS "Student can insert their own clinic" ON public.tutor_clinics;
CREATE POLICY "Student can insert their own clinic" ON public.tutor_clinics
  FOR INSERT
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Student can view their own clinic" ON public.tutor_clinics;
CREATE POLICY "Student can view own or public clinics" ON public.tutor_clinics
  FOR SELECT
  USING (
    auth.uid() = student_id
    OR is_public = true
    OR EXISTS (
      SELECT 1 FROM public.tutor_clinic_participants cp
      WHERE cp.clinic_id = id AND cp.student_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Student can update rating on completed clinic" ON public.tutor_clinics;
CREATE POLICY "Student can update their own clinic" ON public.tutor_clinics
  FOR UPDATE
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Tutor can view assigned clinic" ON public.tutor_clinics;
CREATE POLICY "Tutor can view assigned clinic" ON public.tutor_clinics
  FOR SELECT
  USING (auth.uid() = tutor_id);

DROP POLICY IF EXISTS "Tutor can update assigned clinic" ON public.tutor_clinics;
CREATE POLICY "Tutor can update assigned clinic" ON public.tutor_clinics
  FOR UPDATE
  USING (auth.uid() = tutor_id)
  WITH CHECK (auth.uid() = tutor_id);

DROP POLICY IF EXISTS "Operator can view all clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can view all clinics" ON public.tutor_clinics
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

DROP POLICY IF EXISTS "Operator can insert clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can insert clinics" ON public.tutor_clinics
  FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

DROP POLICY IF EXISTS "Operator can update all clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can update all clinics" ON public.tutor_clinics
  FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );

DROP POLICY IF EXISTS "Operator can delete clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can delete clinics" ON public.tutor_clinics
  FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
    )
  );
