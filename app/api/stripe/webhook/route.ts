import { NextResponse } from 'next/server';
import type Stripe from 'stripe';

import { createAdminClient } from '@/lib/supabase/admin';
import { getStripe, productPlanFromPriceId } from '@/lib/stripe';

export const runtime = 'nodejs';

function metadataUserId(meta: Stripe.Metadata | null | undefined): string | null {
  if (!meta) return null;
  return meta.user_id ?? meta.userId ?? null;
}

function planFromSessionMetadata(
  planRaw: string | undefined,
  subscriptionId: string | null,
): { plan: 'starter' | 'pro' | 'elite'; product_plan: string | null } {
  if (planRaw === 'trial') {
    return { plan: 'starter', product_plan: 'trial' };
  }
  if (planRaw === 'starter' || planRaw === 'pro' || planRaw === 'elite') {
    return { plan: planRaw, product_plan: planRaw };
  }
  if (subscriptionId) {
    return { plan: 'starter', product_plan: 'starter' };
  }
  return { plan: 'starter', product_plan: null };
}

export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('[Webhook] STRIPE_WEBHOOK_SECRET not set');
    return NextResponse.json({ error: 'Webhook not configured' }, { status: 500 });
  }

  const body = await request.text();
  const sig = request.headers.get('stripe-signature');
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
  const now = new Date().toISOString();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId =
          session.client_reference_id ??
          metadataUserId(session.metadata) ??
          null;

        const customerId =
          typeof session.customer === 'string'
            ? session.customer
            : (session.customer as Stripe.Customer | null)?.id ?? null;

        const subscriptionIdStr =
          typeof session.subscription === 'string'
            ? session.subscription
            : (session.subscription as Stripe.Subscription | null)?.id ?? null;

        if (!userId || !customerId) {
          console.warn('[Webhook] checkout.session.completed: missing user_id or customer');
          break;
        }

        const planMeta = session.metadata?.plan;
        const { plan, product_plan } = planFromSessionMetadata(planMeta, subscriptionIdStr);

        let status: string = 'active';
        if (planMeta === 'trial') status = 'trialing';

        let expiresAt: string | null = null;
        if (subscriptionIdStr) {
          const sub = await stripe.subscriptions.retrieve(subscriptionIdStr);
          if (sub.current_period_end) {
            expiresAt = new Date(sub.current_period_end * 1000).toISOString();
          }
          if (sub.status === 'trialing') status = 'trialing';
        }

        const { error: upsertError } = await admin.from('subscriptions').upsert(
          {
            user_id: userId,
            plan,
            product_plan,
            status,
            stripe_customer_id: customerId,
            stripe_subscription_id: subscriptionIdStr,
            expires_at: expiresAt,
            updated_at: now,
          },
          { onConflict: 'user_id' },
        );

        if (upsertError) {
          console.error(`[Webhook] Failed to upsert subscription for user ${userId}:`, upsertError);
          throw new Error(`Database upsert failed: ${upsertError.message}`);
        }

        console.log(`[Webhook] checkout completed for user ${userId} plan=${plan} product_plan=${product_plan}`);
        break;
      }

      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = typeof subscription.customer === 'string' ? subscription.customer : null;
        if (!customerId) break;

        let userId = metadataUserId(subscription.metadata);
        if (!userId) {
          const { data: row } = await admin
            .from('subscriptions')
            .select('user_id')
            .eq('stripe_customer_id', customerId)
            .maybeSingle();
          userId = row?.user_id ?? null;
        }
        if (!userId) {
          console.warn('[Webhook] subscription.updated: no user_id');
          break;
        }

        const st = subscription.status;
        if (st === 'past_due' || st === 'unpaid') {
          const { error: updateError } = await admin
            .from('subscriptions')
            .update({
              plan: 'starter',
              status: st,
              updated_at: now,
            })
            .eq('user_id', userId);
          
          if (updateError) {
            console.error(`[Webhook] Failed to update subscription status for user ${userId}:`, updateError);
            throw new Error(`Database update failed: ${updateError.message}`);
          }
          console.log(`[Webhook] User ${userId} downgraded to starter (${st})`);
          break;
        }

        if (st === 'canceled') {
          break;
        }

        const priceId = subscription.items.data[0]?.price?.id;
        const pp = priceId ? productPlanFromPriceId(priceId) : null;
        let plan: 'starter' | 'pro' | 'elite' = 'starter';
        if (pp === 'pro') plan = 'pro';
        else if (pp === 'elite') plan = 'elite';
        else if (pp === 'starter' || pp === 'trial') plan = 'starter';

        const periodEnd = subscription.current_period_end
          ? new Date(subscription.current_period_end * 1000).toISOString()
          : null;

        let statusOut = 'active';
        if (st === 'trialing') statusOut = 'trialing';

        const { error: updateError2 } = await admin
          .from('subscriptions')
          .update({
            plan,
            product_plan: pp ?? 'starter',
            status: statusOut,
            stripe_subscription_id: subscription.id,
            expires_at: periodEnd,
            updated_at: now,
          })
          .eq('user_id', userId);

        if (updateError2) {
          console.error(`[Webhook] Failed to update subscription for user ${userId}:`, updateError2);
          throw new Error(`Database update failed: ${updateError2.message}`);
        }

        console.log(`[Webhook] subscription.updated user ${userId} -> ${plan} (${st})`);
        break;
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const customerId = typeof subscription.customer === 'string' ? subscription.customer : null;
        let userId = metadataUserId(subscription.metadata);

        if (!userId && customerId) {
          const { data: row } = await admin
            .from('subscriptions')
            .select('user_id')
            .eq('stripe_customer_id', customerId)
            .maybeSingle();
          userId = row?.user_id ?? null;
        }
        if (!userId) break;

        const { error: deleteError } = await admin
          .from('subscriptions')
          .update({
            plan: 'starter',
            status: 'cancelled',
            stripe_subscription_id: null,
            updated_at: now,
          })
          .eq('user_id', userId);

        if (deleteError) {
          console.error(`[Webhook] Failed to update subscription on deletion for user ${userId}:`, deleteError);
          throw new Error(`Database update failed: ${deleteError.message}`);
        }

        console.log(`[Webhook] subscription.deleted user ${userId} -> starter / cancelled`);
        break;
      }

      case 'invoice.paid': {
        const invoice = event.data.object as Stripe.Invoice;
        const subId = typeof invoice.subscription === 'string' ? invoice.subscription : null;
        console.log(`[Webhook] invoice.paid sub=${subId} amount_paid=${invoice.amount_paid}`);
        
        // Invoice paid events are already handled by subscription.updated events
        // This is kept for logging and future reconciliation purposes
        // If we need to sync invoice status, we can query by stripe_subscription_id
        if (subId) {
          const { data: sub } = await admin
            .from('subscriptions')
            .select('user_id')
            .eq('stripe_subscription_id', subId)
            .maybeSingle();
          
          if (sub?.user_id) {
            console.log(`[Webhook] invoice.paid confirmed for user ${sub.user_id}`);
          }
        }
        break;
      }

      default:
        break;
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Webhook handler error';
    console.error('[Webhook] Handler error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
