# Prompt & credit system (canonical)

**This document is the source of truth.** Any AI or human changing billing, gating, or tool pages must read this first and must not break these rules.

## Core rule

**One credit = one AI API call.** Every route that invokes the AI engine must:

1. Call `gateAiRequest()` from `lib/ai-credits.ts` **before** the AI call (wraps `checkDailyResponseUsage`).
2. Return `402` with `{ code: 'PAYWALL', usage }` if not allowed.
3. Call `consumeAiCredit()` **after each successful** AI model response (wraps `incrementResponseUsage` + fresh usage).
4. Include `usageFields(usage)` in the JSON response when possible.

Legacy direct calls to `checkDailyResponseUsage` / `incrementResponseUsage` still work; prefer `lib/ai-credits.ts` for new routes.

**Client:** after every successful AI fetch, call `afterAiCall()` from `useUsageGate()` so `PromptCounter` updates (Deep Read chat was missing this on success).

Never gate on `hasActiveSubscription` alone for credits — use `usage.allowed`.

## Plan caps (`lib/usage.ts`)

| Tier | Credits | Window |
|------|---------|--------|
| **free** (included / unpaid) | **0** | daily |
| **starter** | 60 | rolling 7 days |
| **pro** | 300 | rolling 7 days |
| **elite** | unlimited | — |
| **trial** (3-day) | 20 | trial window |

Constants: `FREE_DAILY_CAP = 0`, `STARTER_WEEKLY_CAP = 60`, `WEEKLY_PRO_CAP = 300`, `TRIAL_WINDOW_TOTAL = 20`.

Free tier always has `allowed: false` → always out of credits.

## Server helpers (do not duplicate logic elsewhere)

| Function | File | Purpose |
|----------|------|---------|
| `isOutOfCredits` | `lib/usage-core.ts` | **Client-safe** — `!unlimited && !allowed` |
| `UsageCheckResult` type | `lib/usage-core.ts` | Import types/helpers here in client components |
| `gateAiRequest` / `consumeAiCredit` | `lib/ai-credits.ts` | **Preferred** server helpers for AI routes |
| `checkDailyResponseUsage` | `lib/usage.ts` | **Server only** — resolve plan + used count + `allowed` |
| `incrementResponseUsage` | `lib/usage.ts` | **Server only** — +1 credit after successful AI call |
| `afterAiCall` | `lib/use-usage-gate.ts` | **Client** — refresh `/api/usage` after successful AI call |
| `GET /api/usage` | `app/api/usage/route.ts` | Returns `allowed`, `creditsRemaining`, `hasActiveSubscription` |

**Client vs server:** Client code imports `@/lib/usage-core` only. Server/API code imports `@/lib/usage`. Never import server modules from `'use client'` files.

## Routes that MUST check + increment

- `POST /api/generate` — chat reply generation
- `POST /api/deep-read` — deep read analysis
- `POST /api/deep-read/chat` — deep read chat message
- `POST /api/paraphrase`
- `POST /api/pickup`
- `POST /api/icebreaker`
- `POST /api/train` — character training
- `POST /api/characters` — create profile (1 credit on create)

When adding a **new** AI route, follow the same pattern.

## Client gating (UI)

### Hook: `lib/use-usage-gate.ts`

- Fetches `/api/usage`.
- **`afterAiCall()`** — call after every successful AI request so the prompt counter decrements in the UI.
- **`atLimit`** = `isOutOfCredits(eu)` only. Never set `atLimit` from `hasActiveSubscription` or `plan === 'free'` alone.
- **`isFreeUser`** = `plan === 'free'` (for copy only, not for credit math).
- Use `{ autoPaywall: false }` on tool pages that show the banner instead of a modal.

### Banner: `components/OutOfPromptsBanner.tsx`

Show when **`atLimit` is true**:

- Title: **"You've run out of responses today"**
- Subtitle: **"Upgrade to keep rewriting messages."**
- CTA: **Upgrade Now** → `/upgrade`

Used on: Create Profile, Deep Read, Paraphrase (and similar tool pages).

**Do not** show this banner when the user has credits (`allowed === true`).

### Prompt counter: `components/PromptCounter.tsx`

Displays `creditsRemaining / dailyLimit` from `/api/usage`. Use `creditsRemaining` when present.

### Blocked actions when `atLimit`

- Disable primary buttons (grayed out, `disabled:cursor-not-allowed`).
- Label: **"Out of prompts — Upgrade"**.
- Do not fire API requests when `atLimit`.
- Users may still type in forms; only generation/submit is blocked.

## What NOT to do (common breakages)

1. **Do not** use `hasActiveSubscription === false` to mean “out of credits” — paid users can have credits while Stripe `status` lags.
2. **Do not** show `OutOfPromptsBanner` for paid users who still have `allowed: true`.
3. **Do not** skip `incrementResponseUsage` on AI routes.
4. **Do not** skip `checkDailyResponseUsage` before AI routes.
5. **Do not** replace banner gating with popups on Create / Deep Read / Paraphrase unless explicitly requested.
6. **Do not** import `@/lib/usage` or `@/lib/auth-admin` from `'use client'` files — use `@/lib/usage-core` (avoids `server-only` build errors).
7. **Do not** change plan caps in UI only — change `lib/usage.ts` and keep `constants/limits.ts` character slots aligned.

## Login vs credits

- **Login redirect** (`lib/post-login-destination.ts`, auth callback): uses `hasActiveSubscription` / Stripe status → `/dashboard` vs `/upgrade`.
- **In-app tool gating**: uses **`allowed` / `isOutOfCredits`** only.

These are related but not interchangeable.

## Upgrade page plan cards (visual only)

- **Weekly Pro** = “Most Popular” — accent border + glow.
- **Starter, Elite, Trial** — subtle borders; Starter/Trial use orange accent badges (not green).
- Do not change prices or Stripe checkout logic when adjusting card styles.

## Files to touch when extending credits

```
lib/ai-credits.ts
lib/usage-core.ts
lib/usage.ts
app/api/usage/route.ts
components/OutOfPromptsBanner.tsx
components/PromptCounter.tsx
docs/PROMPT-CREDITS.md          ← update this doc
.cursor/rules/prompt-credits.mdc ← Cursor always reads this
```

When in doubt, run `npx tsc --noEmit` and manually verify: free user sees banner; paid user with 1+ credit does not.
