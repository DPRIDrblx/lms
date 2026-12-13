-- ============================================================
-- NIA Tutoring Online (NTO) & Schedule Management Enhancements
-- Adds reschedule audit fields and online session state
-- ============================================================

ALTER TABLE public.center_schedules
ADD COLUMN IF NOT EXISTS is_rescheduled BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS rescheduled_from TIMESTAMPTZ DEFAULT NULL,
ADD COLUMN IF NOT EXISTS reschedule_reason TEXT DEFAULT NULL,
ADD COLUMN IF NOT EXISTS online_session_state TEXT DEFAULT 'live';
