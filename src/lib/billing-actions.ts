'use server';

import { headers } from 'next/headers';
import { db, q } from './supabase-server';
import { getAuthenticatedUserId } from './auth-actions';
import { stripe, priceFor } from './stripe';

async function account() {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please sign in first.');
  // .single() errors when the row is missing, so a returned row is never null.
  const row = (await q(
    db.from('profiles').select('plan, stripe_customer_id').eq('id', userId).single<{ plan: string; stripe_customer_id: string | null }>(),
  ))!;
  return { userId, plan: row.plan, customerId: row.stripe_customer_id };
}

async function origin() {
  const h = await headers();
  return h.get('origin') ?? `https://${h.get('host')}`;
}

// The Stripe Customer is created up front and saved on the profile, so every webhook event
// maps back to the user through its `customer` id.
async function ensureCustomer(userId: string, customerId: string | null) {
  if (customerId) return customerId;
  const { data } = await db.auth.admin.getUserById(userId);
  const customer = await stripe().customers.create(
    { email: data.user?.email, metadata: { user_id: userId } },
    { idempotencyKey: `customer-${userId}` },
  );
  await q(db.from('profiles').update({ stripe_customer_id: customer.id }).eq('id', userId));
  return customer.id;
}

// Returns the URL to send the browser to: Stripe Checkout for a new subscription, or the
// Customer Portal if the user already pays (plan changes and cancellation happen there).
export async function startCheckout(plan: string): Promise<string> {
  const price = priceFor(plan);
  if (!price) throw new Error('Unknown plan.');
  const { userId, plan: current, customerId } = await account();
  if (current === 'Pro' || current === 'Premium') return openBillingPortal();

  const customer = await ensureCustomer(userId, customerId);
  const base = await origin();
  const session = await stripe().checkout.sessions.create({
    mode: 'subscription',
    customer,
    client_reference_id: userId,
    line_items: [{ price, quantity: 1 }],
    success_url: `${base}/profile?checkout=success`,
    cancel_url: `${base}/profile?checkout=cancelled`,
    integration_identifier: 'moneyplan_plans_qkzrvtwm',
  });
  return session.url!;
}

export async function openBillingPortal(): Promise<string> {
  const { customerId } = await account();
  if (!customerId) throw new Error('No billing account yet. Pick a plan first.');
  const session = await stripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${await origin()}/profile`,
  });
  return session.url;
}
