import { createHmac, timingSafeEqual } from 'node:crypto';
import { db, q } from './supabase-server';

// Webhooks: Razorpay signs the raw request body with HMAC-SHA256 keyed by the webhook secret.
export function validSignature(body: string, signature: string, secret: string): boolean {
  const expected = Buffer.from(createHmac('sha256', secret).update(body).digest('hex'));
  const given = Buffer.from(signature);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// Server-only Razorpay REST client (Basic auth with the key id and secret).
// Keys are read on first use so `next build` works without them.
export function razorpayKeyId(): string {
  const id = process.env.RAZORPAY_KEY_ID;
  if (!id) throw new Error('Set RAZORPAY_KEY_ID in .env');
  return id;
}

export async function rzp<T = RazorpaySubscription>(path: string, method = 'GET', body?: object): Promise<T> {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) throw new Error('Set RAZORPAY_KEY_SECRET in .env');
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method,
    headers: {
      Authorization: `Basic ${Buffer.from(`${razorpayKeyId()}:${secret}`).toString('base64')}`,
      'Content-Type': 'application/json',
    },
    body: body && JSON.stringify(body),
  });
  const json = await res.json();
  if (!res.ok) {
    throw Object.assign(new Error(json?.error?.description ?? `Razorpay request failed (${res.status})`), { status: res.status });
  }
  return json;
}

export interface RazorpaySubscription {
  id: string;
  plan_id: string;
  status: 'created' | 'authenticated' | 'active' | 'pending' | 'halted' | 'cancelled' | 'completed' | 'expired' | 'paused';
}

// Statuses that still entitle the user to their plan. `pending` = a renewal failed and
// Razorpay is retrying; it moves to `halted` when retries run out.
export const PAYING = ['authenticated', 'active', 'pending'];

// Paid plan id (as stored in profiles.plan) + billing period -> Razorpay Plan id (plan_...), created in the Dashboard.
const planEnv = {
  Pro: { monthly: 'RAZORPAY_PLAN_PRO', yearly: 'RAZORPAY_PLAN_PRO_YEARLY' },
  Premium: { monthly: 'RAZORPAY_PLAN_PREMIUM', yearly: 'RAZORPAY_PLAN_PREMIUM_YEARLY' },
} as const;
export type PaidPlan = keyof typeof planEnv;
export type Billing = 'monthly' | 'yearly';

export function razorpayPlanFor(plan: string, billing: Billing = 'monthly'): string | undefined {
  return plan in planEnv ? process.env[planEnv[plan as PaidPlan][billing]] : undefined;
}

export function planForRazorpay(planId: string): PaidPlan | undefined {
  return (Object.keys(planEnv) as PaidPlan[]).find((p) =>
    Object.values(planEnv[p]).some((env) => process.env[env] === planId),
  );
}

// Set profiles.plan from the subscription as Razorpay reports it now (not from an event body),
// so out-of-order or retried webhooks can't leave a stale plan. Profiles that have since moved
// to a newer subscription don't match the old id and are left alone.
export async function syncPlan(subscriptionId: string) {
  const sub = await rzp(`/subscriptions/${subscriptionId}`);
  const plan = (PAYING.includes(sub.status) && planForRazorpay(sub.plan_id)) || 'Starter';
  await q(db.from('profiles').update({ plan }).eq('razorpay_subscription_id', subscriptionId));
}
