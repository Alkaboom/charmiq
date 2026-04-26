-- Ensure subscriptions table has all needed columns
-- Safe to run multiple times

alter table public.subscriptions
  add column if not exists product_plan text;

alter table public.subscriptions
  add column if not exists expires_at timestamptz;

alter table public.subscriptions
  add column if not exists status text default 'active';

-- Also ensure 'starter' is in the plan check
alter table public.subscriptions
  drop constraint if exists subscriptions_plan_check;

alter table public.subscriptions
  add constraint subscriptions_plan_check
  check (plan in ('free', 'starter', 'pro', 'elite'));
