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

## Stack

Next.js app in `app/`, Supabase auth/DB, Stripe checkout (do not modify Stripe routes without explicit request).
