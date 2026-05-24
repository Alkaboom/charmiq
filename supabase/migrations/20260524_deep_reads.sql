-- Deep Read: screenshot analysis + Charm chat per character
-- Run in Supabase SQL Editor or via migration tooling

CREATE TABLE IF NOT EXISTS public.deep_reads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  character_id UUID REFERENCES public.characters(id) ON DELETE CASCADE,
  screenshot_urls TEXT[] DEFAULT '{}',
  analysis_json JSONB,
  interest_history JSONB DEFAULT '[]',
  charm_messages JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS deep_reads_user_character_idx
  ON public.deep_reads (user_id, character_id);

ALTER TABLE public.deep_reads ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own deep reads" ON public.deep_reads;
CREATE POLICY "Users can manage own deep reads"
  ON public.deep_reads
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Private storage bucket for Deep Read screenshots
INSERT INTO storage.buckets (id, name, public)
VALUES ('deep-read-screenshots', 'deep-read-screenshots', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "deep_read read own" ON storage.objects;
DROP POLICY IF EXISTS "deep_read insert own" ON storage.objects;
DROP POLICY IF EXISTS "deep_read update own" ON storage.objects;
DROP POLICY IF EXISTS "deep_read delete own" ON storage.objects;

CREATE POLICY "deep_read read own"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'deep-read-screenshots'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "deep_read insert own"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'deep-read-screenshots'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "deep_read update own"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'deep-read-screenshots'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "deep_read delete own"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'deep-read-screenshots'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );
