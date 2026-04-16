-- Run this in Supabase SQL Editor if `character_training_log` is missing.
-- Requires: extension pgcrypto (gen_random_uuid) — enabled by default on Supabase.

CREATE TABLE IF NOT EXISTS public.character_training_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id uuid NOT NULL REFERENCES public.characters (id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  trained_at timestamptz NOT NULL DEFAULT now(),
  screenshot_count integer DEFAULT 0,
  personality_notes text DEFAULT '',
  context_description text DEFAULT '',
  platform text DEFAULT '',
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'complete', 'failed'))
);

CREATE INDEX IF NOT EXISTS character_training_log_character_id_idx
  ON public.character_training_log (character_id);
CREATE INDEX IF NOT EXISTS character_training_log_user_id_idx
  ON public.character_training_log (user_id);

ALTER TABLE public.character_training_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "character_training_log_own" ON public.character_training_log;
CREATE POLICY "character_training_log_own" ON public.character_training_log
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS personality_notes text DEFAULT '';

-- If personality_notes already exists as NOT NULL without default, this may no-op; app still works.
UPDATE public.characters SET personality_notes = '' WHERE personality_notes IS NULL;

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS training_screenshot_count integer DEFAULT 0;

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS last_trained_at timestamptz;

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS is_trained boolean DEFAULT false;
