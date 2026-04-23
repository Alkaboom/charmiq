-- Optional product line (trial, starter, weekly, monthly) for prompt limits. Run in Supabase SQL if not applied.
alter table public.subscriptions
  add column if not exists product_plan text;

comment on column public.subscriptions.product_plan is 'Stripe product: trial | starter | weekly | monthly; null for free/legacy';
