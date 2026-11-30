import { NextResponse } from 'next/server';
import type Stripe from 'stripe';
import { db, q } from '@/lib/supabase-server';
import { stripe, planFor } from '@/lib/stripe';

const PAYING = new Set<Stripe.Subscription.Status>(['active', 'trialing', 'past_due']);

// Recompute the plan from the customer's current subscriptions instead of trusting one event,
// so out-of-order or retried events can't leave a stale plan behind.
async function syncPlan(customerId: string) {
  const subs = await stripe().subscriptions.list({ customer: customerId, status: 'all', limit: 10 });
  const live = subs.data.find((s) => PAYING.has(s.status));
  const plan = (live && planFor(live.items.data[0]?.price.id)) || 'Starter';
  await q(db.from('profiles').update({ plan }).eq('stripe_customer_id', customerId));
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Webhook secret not set' }, { status: 500 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), req.headers.get('stripe-signature') ?? '', secret);
  } catch {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
  }

  switch (event.type) {
    case 'customer.subscription.created':
    case 'customer.subscription.updated':
    case 'customer.subscription.deleted': {
      const c = event.data.object.customer;
      await syncPlan(typeof c === 'string' ? c : c.id);
      break;
    }
  }
  return NextResponse.json({ received: true });
}
