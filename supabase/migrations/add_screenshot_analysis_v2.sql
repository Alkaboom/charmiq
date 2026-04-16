-- Run this entire block in Supabase SQL Editor → Run
-- Adds columns extracted from training screenshots (two-step vision analysis)

ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS last_message         text DEFAULT '';
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS conversation_context  text DEFAULT '';
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS communication_style   text DEFAULT '';
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS personality_tone      text DEFAULT '';
ALTER TABLE public.characters ADD COLUMN IF NOT EXISTS personality_extract   text DEFAULT '';
