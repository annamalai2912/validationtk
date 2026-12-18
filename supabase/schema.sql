-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard/project/_/sql)

CREATE TABLE IF NOT EXISTS public.certificates (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('INTERNSHIP', 'WORKSHOP', 'VAC', 'TRAINING', 'ACHIEVEMENT')),
  recipient_name TEXT NOT NULL,
  recipient_email TEXT,
  program_title TEXT NOT NULL,
  focus_area TEXT NOT NULL,
  key_areas TEXT NOT NULL,
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  issue_date TEXT NOT NULL,
  recognition_text TEXT NOT NULL,
  signatory_name TEXT NOT NULL,
  signatory_title TEXT NOT NULL,
  grade_or_hours TEXT,
  status TEXT NOT NULL DEFAULT 'ISSUED' CHECK (status IN ('ISSUED', 'REVOKED')),
  revoked_reason TEXT,
  revoked_at TIMESTAMPTZ,
  credential_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_certificates_type ON public.certificates (type);
CREATE INDEX IF NOT EXISTS idx_certificates_status ON public.certificates (status);
CREATE INDEX IF NOT EXISTS idx_certificates_recipient ON public.certificates (recipient_name);

-- Grant table privileges to Supabase API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.certificates TO anon, authenticated;

-- Enable Row Level Security
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;

-- Allow public read-only verification
DROP POLICY IF EXISTS "Allow public read for verification" ON public.certificates;
CREATE POLICY "Allow public read for verification"
  ON public.certificates
  FOR SELECT
  USING (true);

-- Allow inserts/updates from the app when using the publishable key
DROP POLICY IF EXISTS "Allow app insert certificates" ON public.certificates;
CREATE POLICY "Allow app insert certificates"
  ON public.certificates
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Allow app update certificates" ON public.certificates;
CREATE POLICY "Allow app update certificates"
  ON public.certificates
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Non-destructive migration for Verification Scan Analytics (Feature 6)
ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS verification_count INTEGER NOT NULL DEFAULT 0;

ALTER TABLE public.certificates
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;
