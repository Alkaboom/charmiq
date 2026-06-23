-- Onboarding quiz answers per user (email + segmentation fields).
-- Run in Supabase SQL Editor when ready.

CREATE TABLE IF NOT EXISTS public.user_onboarding_responses (
  user_id uuid PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email text NOT NULL,
  q1_texting_problem text,
  q2_texting_rating text,
  q3_main_goal text,
  q4_age_range text,
  q5_discovery_source text,
  result_type text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_onboarding_responses_email_idx
  ON public.user_onboarding_responses (email);

ALTER TABLE public.user_onboarding_responses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "user_onboarding_responses_own" ON public.user_onboarding_responses;
CREATE POLICY "user_onboarding_responses_own" ON public.user_onboarding_responses
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
