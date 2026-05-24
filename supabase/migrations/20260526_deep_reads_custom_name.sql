-- Standalone Deep Read: custom name, nullable character_id

ALTER TABLE public.deep_reads
  ALTER COLUMN character_id DROP NOT NULL;

ALTER TABLE public.deep_reads
  ADD COLUMN IF NOT EXISTS custom_name TEXT;

ALTER TABLE public.deep_reads
  ADD COLUMN IF NOT EXISTS platform TEXT DEFAULT 'Messages';

DROP INDEX IF EXISTS deep_reads_user_character_idx;

CREATE INDEX IF NOT EXISTS deep_reads_user_updated_idx
  ON public.deep_reads (user_id, updated_at DESC);
