# CharmIQ

AI conversation coach — train on chats, pick an avatar, get polished reply options.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Critical: prompt & credit system

**All contributors and AI agents must follow the credit rules.**

| Document | Purpose |
|----------|---------|
| [`docs/PROMPT-CREDITS.md`](docs/PROMPT-CREDITS.md) | **Canonical spec** — plan caps, API routes, UI gating, do-not-break list |
| [`AGENTS.md`](AGENTS.md) | Short agent checklist |
| [`.cursor/rules/prompt-credits.mdc`](.cursor/rules/prompt-credits.mdc) | Cursor rule (always on) |

Summary:

- **Free/included** users have **0 credits** → out-of-prompts banner, no AI calls.
- **Starter / Pro / Elite** users generate while `allowed === true`; banner only when credits hit **0**.
- Every AI API route checks credits before and increments after (`lib/usage.ts`).
- UI uses `useUsageGate()` + `OutOfPromptsBanner` — not subscription flags — for the banner.

Do not change this system without updating `docs/PROMPT-CREDITS.md`.

## Environment

Copy `.env.example` to `.env.local` and fill Supabase + Stripe keys (never commit secrets).

## Deploy

Production: [charmiqapp.online](https://charmiqapp.online) (Vercel). Ensure env vars match live Stripe price IDs.
