-- Extend subscriptions for Stripe v2: status, created_at, plan values (starter, pro, elite).
-- Run in Supabase SQL Editor if migrations are not auto-applied.

alter table public.subscriptions drop constraint if exists subscriptions_plan_check;

alter table public.subscriptions
  add constraint subscriptions_plan_check
  check (plan in ('free', 'starter', 'pro', 'elite'));

alter table public.subscriptions
  add column if not exists status text;

alter table public.subscriptions
  add column if not exists created_at timestamptz not null default now();

update public.subscriptions
set status = 'active'
where plan in ('pro', 'elite') and status is null and stripe_subscription_id is not null;

update public.subscriptions
set status = 'cancelled'
where plan = 'free' and status is null;

comment on column public.subscriptions.status is 'active | trialing | cancelled | past_due (and null for legacy)';
