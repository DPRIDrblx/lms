-- ============================================================
-- Migration: Klinik Tutor Online (NTO), Klinik Publik, Operator Creation & Tutor NTO Status
-- Jalankan file ini di Supabase Dashboard -> SQL Editor
-- (Aman dijalankan ulang / idempotent, bebas infinite recursion RLS)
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
  ADD COLUMN IF NOT EXISTS online_session_state TEXT DEFAULT 'waiting',
  ADD COLUMN IF NOT EXISTS operator_notes TEXT DEFAULT NULL;

-- 3. Tabel peserta Klinik Tutor (untuk Klinik Publik / Multi-peserta)
CREATE TABLE IF NOT EXISTS public.tutor_clinic_participants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES public.tutor_clinics(id) ON DELETE CASCADE,
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (clinic_id, student_id)
);

CREATE INDEX IF NOT EXISTS idx_tutor_clinic_participants_clinic_id
  ON public.tutor_clinic_participants(clinic_id);
CREATE INDEX IF NOT EXISTS idx_tutor_clinic_participants_student_id
  ON public.tutor_clinic_participants(student_id);

-- 4. SECURITY DEFINER helper functions (mencegah error 42P17 infinite recursion antar policy RLS)
CREATE OR REPLACE FUNCTION public.is_clinic_operator(uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles p
    WHERE p.id = uid
      AND p.role IN ('operator_les', 'super_admin', 'admin', 'tu', 'pengurus_nia')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_clinic_participant(p_clinic_id UUID, p_student_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tutor_clinic_participants cp
    WHERE cp.clinic_id = p_clinic_id
      AND cp.student_id = p_student_id
  );
$$;

CREATE OR REPLACE FUNCTION public.can_view_clinic_participants(p_clinic_id UUID, uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tutor_clinics c
    WHERE c.id = p_clinic_id
      AND (c.is_public = true OR c.student_id = uid OR c.tutor_id = uid)
  );
$$;

CREATE OR REPLACE FUNCTION public.can_join_public_clinic(p_clinic_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.tutor_clinics c
    WHERE c.id = p_clinic_id
      AND c.is_public = true
      AND c.status IN ('pending', 'approved')
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_clinic_operator(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_clinic_participant(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_view_clinic_participants(UUID, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_join_public_clinic(UUID) TO authenticated;

-- 5. Policy RLS pada tutor_clinic_participants
ALTER TABLE public.tutor_clinic_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students can view clinic participants" ON public.tutor_clinic_participants;
DROP POLICY IF EXISTS "Clinic participants viewable by involved users" ON public.tutor_clinic_participants;
CREATE POLICY "Clinic participants viewable by involved users" ON public.tutor_clinic_participants
  FOR SELECT
  USING (
    auth.uid() = student_id
    OR public.can_view_clinic_participants(clinic_id, auth.uid())
    OR public.is_clinic_operator(auth.uid())
  );

DROP POLICY IF EXISTS "Students can join public clinics" ON public.tutor_clinic_participants;
CREATE POLICY "Students can join public clinics" ON public.tutor_clinic_participants
  FOR INSERT
  WITH CHECK (
    (
      auth.uid() = student_id
      AND public.can_join_public_clinic(clinic_id)
    )
    OR public.is_clinic_operator(auth.uid())
  );

DROP POLICY IF EXISTS "Students can update own clinic participation" ON public.tutor_clinic_participants;
CREATE POLICY "Students can update own clinic participation" ON public.tutor_clinic_participants
  FOR UPDATE
  USING (
    auth.uid() = student_id
    OR public.is_clinic_operator(auth.uid())
  )
  WITH CHECK (
    auth.uid() = student_id
    OR public.is_clinic_operator(auth.uid())
  );

DROP POLICY IF EXISTS "Students can leave clinic or operators delete" ON public.tutor_clinic_participants;
CREATE POLICY "Students can leave clinic or operators delete" ON public.tutor_clinic_participants
  FOR DELETE
  USING (
    auth.uid() = student_id
    OR public.is_clinic_operator(auth.uid())
  );

-- 6. Perbarui Policy RLS pada tutor_clinics
ALTER TABLE public.tutor_clinics ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Student can insert their own clinic" ON public.tutor_clinics;
CREATE POLICY "Student can insert their own clinic" ON public.tutor_clinics
  FOR INSERT
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Student can view their own clinic" ON public.tutor_clinics;
DROP POLICY IF EXISTS "Student can view own or public clinics" ON public.tutor_clinics;
CREATE POLICY "Student can view own or public clinics" ON public.tutor_clinics
  FOR SELECT
  USING (
    auth.uid() = student_id
    OR is_public = true
    OR public.is_clinic_participant(id, auth.uid())
  );

DROP POLICY IF EXISTS "Student can update rating on completed clinic" ON public.tutor_clinics;
DROP POLICY IF EXISTS "Student can update their own clinic" ON public.tutor_clinics;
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
DROP POLICY IF EXISTS "Operator Les can manage clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can view all clinics" ON public.tutor_clinics
  FOR SELECT
  USING (public.is_clinic_operator(auth.uid()));

DROP POLICY IF EXISTS "Operator can insert clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can insert clinics" ON public.tutor_clinics
  FOR INSERT
  WITH CHECK (public.is_clinic_operator(auth.uid()));

DROP POLICY IF EXISTS "Operator can update all clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can update all clinics" ON public.tutor_clinics
  FOR UPDATE
  USING (public.is_clinic_operator(auth.uid()));

DROP POLICY IF EXISTS "Operator can delete clinics" ON public.tutor_clinics;
CREATE POLICY "Operator can delete clinics" ON public.tutor_clinics
  FOR DELETE
  USING (public.is_clinic_operator(auth.uid()));

-- 7. Tabel Chat Persisten Klinik Tutor (Siswa <-> Tutor <-> Operator)
CREATE TABLE IF NOT EXISTS public.tutor_clinic_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  clinic_id UUID NOT NULL REFERENCES public.tutor_clinics(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL DEFAULT 'student',
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tutor_clinic_messages_clinic_created
  ON public.tutor_clinic_messages(clinic_id, created_at ASC);

CREATE OR REPLACE FUNCTION public.can_access_clinic_chat(p_clinic_id UUID, uid UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    public.is_clinic_operator(uid)
    OR public.is_clinic_participant(p_clinic_id, uid)
    OR EXISTS (
      SELECT 1
      FROM public.tutor_clinics c
      WHERE c.id = p_clinic_id
        AND (c.student_id = uid OR c.tutor_id = uid)
    )
  );
$$;

GRANT EXECUTE ON FUNCTION public.can_access_clinic_chat(UUID, UUID) TO authenticated;

ALTER TABLE public.tutor_clinic_messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Clinic chat viewable by involved users" ON public.tutor_clinic_messages;
CREATE POLICY "Clinic chat viewable by involved users" ON public.tutor_clinic_messages
  FOR SELECT
  USING (public.can_access_clinic_chat(clinic_id, auth.uid()));

DROP POLICY IF EXISTS "Clinic chat insertable by involved users" ON public.tutor_clinic_messages;
CREATE POLICY "Clinic chat insertable by involved users" ON public.tutor_clinic_messages
  FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id
    AND public.can_access_clinic_chat(clinic_id, auth.uid())
  );

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.tutor_clinic_messages;
EXCEPTION
  WHEN duplicate_object THEN NULL;
  WHEN undefined_object THEN NULL;
END $$;

