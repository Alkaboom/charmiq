import { NextResponse } from 'next/server';
import type Stripe from 'stripe';

import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe, planFromPriceId, dbTierFromPlan } from '@/lib/stripe';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  // ── Verify webhook signature ───────────────────────────────────────────
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[Webhook] STRIPE_WEBHOOK_SECRET not set');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  const body = await request.text();
  const sig  = request.headers.get('stripe-signature');
  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 });
  }

  const stripe = getStripe();
  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, secret);
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Invalid signature';
    console.error('[Webhook] Signature verification failed:', msg);
    return NextResponse.json({ error: msg }, { status: 400 });
  }

  const admin = createAdminClient();

  try {
    switch (event.type) {

      // ── Checkout completed → activate subscription ───────────────────
      case 'checkout.session.completed': {
        const session    = event.data.object as Stripe.Checkout.Session;
        const userId     = session.client_reference_id ?? session.metadata?.user_id;
        const customerId = typeof session.customer === 'string'
          ? session.customer
          : (session.customer as Stripe.Customer | null)?.id;

        // One-time payments (Starter Pack or $0.99 Trial) — both map to `pro` tier.
        // Trial gets a 3-day expires_at; Starter never expires.
        if (
          session.mode === 'payment' &&
          (session.metadata?.plan === 'starter' || session.metadata?.plan === 'trial')
        ) {
          if (!userId || !customerId) {
            console.warn(
              `[Webhook] checkout.session.completed (${session.metadata.plan}): missing userId or customerId`,
            );
            break;
          }

          const isTrial   = session.metadata.plan === 'trial';
          const expiresAt = isTrial
            ? new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString()
            : null;

          await admin.from('subscriptions').upsert(
            {
              user_id:                userId,
              plan:                   'pro',
              stripe_customer_id:     customerId,
              stripe_subscription_id: null,
              expires_at:             expiresAt,
              updated_at:             new Date().toISOString(),
            },
            { onConflict: 'user_id' },
          );
          console.log(
            `[Webhook] One-time ${session.metadata.plan} recorded for user ${userId} (expires: ${expiresAt ?? 'never'})`,
          );
          break;
        }

        const subscriptionId = typeof session.subscription === 'string'
          ? session.subscription
          : (session.subscription as Stripe.Subscription | null)?.id;

        if (!userId || !customerId || !subscriptionId) {
          console.warn('[Webhook] checkout.session.completed: missing userId/customerId/subscriptionId');
          break;
        }

        const sub     = await stripe.subscriptions.retrieve(subscriptionId);
        const priceId = sub.items.data[0]?.price?.id;
        const plan    = priceId ? planFromPriceId(priceId) : null;

        if (!plan) {
          console.warn('[Webhook] checkout.session.completed: unknown priceId', priceId);
          break;
        }

        // Stripe period end → expiry timestamp (stripe is source of truth)
        const expiresAt = sub.current_period_end
          ? new Date(sub.current_period_end * 1000).toISOString()
          : null;

        await admin.from('subscriptions').upsert(
          {
            user_id:                userId,
            plan:                   dbTierFromPlan(plan),
            stripe_customer_id:     customerId,
            stripe_subscription_id: subscriptionId,
            expires_at:             expiresAt,
            updated_at:             new Date().toISOString(),
          },
          { onConflict: 'user_id' },
        );

        console.log(`[Webhook] Activated plan "${plan}" (tier: ${dbTierFromPlan(plan)}) for user ${userId}`);
        break;
      }

      // ── Subscription updated → sync plan ────────────────────────────
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId   = typeof subscription.customer === 'string'
          ? subscription.customer : null;
        if (!customerId) break;

        const { data: row } = await admin
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .maybeSingle();

        if (!row?.user_id) break;

        // Cancelled or past_due → downgrade to free
        if (subscription.status === 'canceled' || subscription.status === 'past_due') {
          await admin
            .from('subscriptions')
            .update({
              plan:                   'free',
              stripe_subscription_id: null,
              expires_at:             null,
              updated_at:             new Date().toISOString(),
            })
            .eq('user_id', row.user_id);
          console.log(`[Webhook] Downgraded user ${row.user_id} to free (status: ${subscription.status})`);
          break;
        }

        // Active / trialing → update plan and expiry
        const priceId = subscription.items.data[0]?.price?.id;
        const plan    = priceId ? planFromPriceId(priceId) : null;
        if (!plan) break;

        const periodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000).toISOString()
          : null;

        await admin
          .from('subscriptions')
          .update({
            plan:                   dbTierFromPlan(plan),
            stripe_subscription_id: subscription.id,
            expires_at:             periodEnd,
            updated_at:             new Date().toISOString(),
          })
          .eq('user_id', row.user_id);

        console.log(`[Webhook] Updated plan to "${plan}" (tier: ${dbTierFromPlan(plan)}) for user ${row.user_id}`);
        break;
      }

      // ── Subscription deleted → downgrade to free ─────────────────────
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId   = typeof subscription.customer === 'string'
          ? subscription.customer : null;
        if (!customerId) break;

        const { data: row } = await admin
          .from('subscriptions')
          .select('user_id')
          .eq('stripe_customer_id', customerId)
          .maybeSingle();

        if (!row?.user_id) break;

        await admin
          .from('subscriptions')
          .update({
            plan:                   'free',
            stripe_subscription_id: null,
            expires_at:             null,
            updated_at:             new Date().toISOString(),
          })
          .eq('user_id', row.user_id);

        console.log(`[Webhook] Subscription deleted — downgraded user ${row.user_id} to free`);
        break;
      }

      // ── Trial will end soon (optional reminder hook) ──────────────────
      case 'customer.subscription.trial_will_end': {
        // You can send reminder emails here in future
        console.log('[Webhook] Trial ending soon for subscription:', (event.data.object as Stripe.Subscription).id);
        break;
      }

      default:
        // Unhandled event — ignore
        break;
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Webhook handler error';
    console.error('[Webhook] Handler error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
