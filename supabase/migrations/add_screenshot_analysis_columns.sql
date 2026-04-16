-- Run this in Supabase SQL Editor → Run
-- Adds columns extracted from training screenshots via Grok 4.1 Fast vision analysis.

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS last_message text NOT NULL DEFAULT '';

ALTER TABLE public.characters
  ADD COLUMN IF NOT EXISTS conversation_context text NOT NULL DEFAULT '';
