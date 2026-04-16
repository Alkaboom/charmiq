-- Adds expires_at to subscriptions so the Stripe webhook can store the
-- current_period_end (or trial_end) timestamp.
--
-- Safe to re-run: uses IF NOT EXISTS.

alter table public.subscriptions
  add column if not exists expires_at timestamptz;
