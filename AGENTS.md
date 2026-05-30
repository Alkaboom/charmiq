# CharmIQ — agent instructions

## Before any change

1. Read **`docs/PROMPT-CREDITS.md`** if the task touches subscriptions, credits, tool pages, AI routes, upgrade UI, or paywalls.
2. Follow **`.cursor/rules/prompt-credits.mdc`** (always applied in Cursor).

## Prompt / credit system (summary)

- **1 API call = 1 credit** (`checkDailyResponseUsage` → AI → `incrementResponseUsage`).
- **Free tier = 0 credits** — always show out-of-prompts banner; block generate/submit.
- **Paid with credits** — no banner; allow generation.
- **Paid at 0 credits** — banner + block; label buttons "Out of prompts — Upgrade".
- Client gate: `useUsageGate()` → `atLimit` = `isOutOfCredits()` only.

## Do not break

- `lib/usage.ts`, `lib/use-usage-gate.ts`, `components/OutOfPromptsBanner.tsx`
- 402 PAYWALL responses on AI routes
- Upgrade plan card styling rules (see docs)

## Mobile phone preview (390px frame)

- Shell: `MOBILE_FRAME_CLASS` in `lib/mobile-shell.ts` (`AppShell` mobile mode).
- **Do not use viewport `fixed`** for nav, composers, or modals inside the app — they escape the frame on desktop phone toggle. Use in-flow layout, `sticky`, or `absolute` inside a `relative` page. Bottom nav: `<BottomNav inFrame />`.
- Deep Read session composer: `.deep-read-composer-dock` (opaque, in-flow above in-frame nav).

## Admin analytics

- Dashboard: `/admin` (admin email only). See **`docs/ADMIN-ANALYTICS.md`**.
- Requires `analytics_events` table (`supabase/migrations/20260527_analytics_events.sql`).

## Stack

Next.js app in `app/`, Supabase auth/DB, Stripe checkout (do not modify Stripe routes without explicit request).

## Auth (email signup)

- Email/password signup uses `POST /api/auth/signup` (service role) to create **confirmed** users — no inbox verification step.
- Login auto-confirms legacy unverified accounts via `POST /api/auth/confirm-email` when Supabase returns "Email not confirmed".
- In Supabase Dashboard → Authentication → Providers → Email, turn **off** "Confirm email" so behavior matches production.
