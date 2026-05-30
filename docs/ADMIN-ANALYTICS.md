# Admin analytics

Admin-only dashboard at `/admin` (Settings → Admin Panel). Requires `ADMIN_EMAIL` / `ADMIN_EMAILS`.

## Database setup

Run in **Supabase → SQL Editor** (once per project):

`supabase/migrations/20260527_analytics_events.sql`

Creates `public.analytics_events` (service-role writes only; no client RLS policies).

## What is tracked

| Event | When |
|-------|------|
| `onboarding_view` | Landing quiz (`/onboarding`) |
| `onboarding_step` | Each quiz question |
| `onboarding_complete` | Quiz result shown |
| `onboarding_skip` | Skip to signup |
| `onboarding_cta` | Trial or plans link on result |
| `signup_complete` | Successful signup API |
| `ai_success` / `ai_paywall` | Per AI feature (server) |
| `settings_admin_click` | Settings → Admin Panel |
| `install_app_click` | PWA install button |
| `upgrade_view` | Upgrade page (once per tab session) |
| `dashboard_view` | Dashboard (once per tab session) |

## Admin UI

- **Analytics** tab: clickable metrics, **7 / 30 day** line charts, funnel, feature breakdown, marketing, top users.
- **Users** tab: subscriptions, gift plan, Stripe link, delete.

Data is **aggregates only** — not user message content.

## Local dev

1. Apply migration above.
2. `npm run dev`
3. Visit `/onboarding` in a private window, then sign in as admin → `/admin` → Refresh all.

Numbers only grow after this tracking ships; there is no historical backfill.
