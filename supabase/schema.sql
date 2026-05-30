-- CharmIQ — paste this entire file into Supabase SQL Editor and click Run.
-- Safe to re-run: policies are dropped before recreate.

-- Extensions
create extension if not exists "uuid-ossp";

-- Subscriptions (1:1 with user)
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade unique,
  plan text not null default 'free' check (plan in ('free', 'pro', 'elite')),
  stripe_customer_id text,
  stripe_subscription_id text,
  expires_at timestamptz,
  product_plan text,
  updated_at timestamptz not null default now()
);

-- Backfill: add expires_at column on existing installs (safe to re-run)
alter table public.subscriptions
  add column if not exists expires_at timestamptz;

-- Characters
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  platform text not null,
  context text not null default '',
  tags text[] not null default '{}',
  personality_notes text not null default '',
  selected_avatar text not null default 'charmer',
  is_trained boolean not null default false,
  last_message text not null default '',
  conversation_context text not null default '',
  communication_style text not null default '',
  personality_tone text not null default '',
  personality_extract text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists characters_user_id_idx on public.characters (user_id);

-- Training screenshots (sort_order = chronological position for AI training)
create table if not exists public.training_screenshots (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  image_url text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists training_screenshots_character_id_idx on public.training_screenshots (character_id);
create index if not exists training_screenshots_character_sort_idx on public.training_screenshots (character_id, sort_order);

-- Messages (each generation round)
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  their_message text not null default '',
  response_smooth text not null default '',
  response_warm text not null default '',
  response_direct text not null default '',
  chosen_response text,
  avatar_used text not null default 'charmer',
  created_at timestamptz not null default now()
);

create index if not exists messages_character_id_idx on public.messages (character_id);

-- Daily usage
create table if not exists public.usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null,
  count integer not null default 0,
  unique (user_id, date)
);

create index if not exists usage_user_date_idx on public.usage (user_id, date);

-- RLS
alter table public.subscriptions enable row level security;
alter table public.characters enable row level security;
alter table public.training_screenshots enable row level security;
alter table public.messages enable row level security;
alter table public.usage enable row level security;

drop policy if exists "subscriptions_own" on public.subscriptions;
create policy "subscriptions_own" on public.subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "characters_own" on public.characters;
create policy "characters_own" on public.characters
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "training_screenshots_own" on public.training_screenshots;
create policy "training_screenshots_own" on public.training_screenshots
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "messages_own" on public.messages;
create policy "messages_own" on public.messages
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "usage_own" on public.usage;
create policy "usage_own" on public.usage
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Storage bucket (private)
insert into storage.buckets (id, name, public)
values ('training', 'training', false)
on conflict (id) do nothing;

drop policy if exists "training read own" on storage.objects;
drop policy if exists "training insert own" on storage.objects;
drop policy if exists "training update own" on storage.objects;
drop policy if exists "training delete own" on storage.objects;

create policy "training read own"
  on storage.objects for select
  using (bucket_id = 'training' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "training insert own"
  on storage.objects for insert
  with check (bucket_id = 'training' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "training update own"
  on storage.objects for update
  using (bucket_id = 'training' and auth.uid()::text = (storage.foldername(name))[1]);

create policy "training delete own"
  on storage.objects for delete
  using (bucket_id = 'training' and auth.uid()::text = (storage.foldername(name))[1]);

-- Existing databases created before sort_order: add column + index
alter table public.training_screenshots add column if not exists sort_order integer not null default 0;
create index if not exists training_screenshots_character_sort_idx on public.training_screenshots (character_id, sort_order);

-- Upload order (DnD) + file name; keep sort_order in sync in app when migrating
alter table public.training_screenshots add column if not exists upload_order integer not null default 0;
alter table public.training_screenshots add column if not exists file_name text;
create index if not exists training_screenshots_character_upload_idx on public.training_screenshots (character_id, upload_order);
update public.training_screenshots set upload_order = sort_order;

-- Character training metadata
alter table public.characters add column if not exists training_screenshot_count integer not null default 0;
alter table public.characters add column if not exists last_trained_at timestamptz;

-- Training run log (see also supabase/migrations/character_training_log.sql)
create table if not exists public.character_training_log (
  id uuid primary key default gen_random_uuid(),
  character_id uuid not null references public.characters (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  trained_at timestamptz not null default now(),
  screenshot_count integer default 0,
  personality_notes text default '',
  context_description text default '',
  platform text default '',
  status text not null default 'pending' check (status in ('pending', 'processing', 'complete', 'failed'))
);

create index if not exists character_training_log_character_id_idx on public.character_training_log (character_id);
create index if not exists character_training_log_user_id_idx on public.character_training_log (user_id);

alter table public.character_training_log enable row level security;

drop policy if exists "character_training_log_own" on public.character_training_log;
create policy "character_training_log_own" on public.character_training_log
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Product analytics (admin dashboard; inserts via service role only)
create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  visitor_id text,
  user_id uuid references auth.users (id) on delete set null,
  session_id text,
  path text,
  meta jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_created_idx on public.analytics_events (created_at desc);
create index if not exists analytics_events_name_created_idx on public.analytics_events (event_name, created_at desc);

alter table public.analytics_events enable row level security;
