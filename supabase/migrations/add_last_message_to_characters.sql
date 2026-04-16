-- Add last_message column to characters table.
-- This stores the final message from her detected during training,
-- so the chat page can auto-generate a response immediately on first open.
alter table public.characters
  add column if not exists last_message text not null default '';
