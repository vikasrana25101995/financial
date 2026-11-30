import Stripe from 'stripe';

// Not wired up yet: payments run on Razorpay (src/lib/razorpay.ts). Kept for adding Stripe later;
// the Stripe Checkout/Portal actions that used this are in git history (commit 845b616).

// Server-only. Created on first use so `next build` works without the secret set.
let client: Stripe | undefined;
export function stripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('Set STRIPE_SECRET_KEY in .env');
  return (client ??= new Stripe(key));
}

// Paid plan id (as stored in profiles.plan) -> Stripe Price id. One Product per plan in Stripe.
const priceEnv = { Pro: 'STRIPE_PRICE_PRO', Premium: 'STRIPE_PRICE_PREMIUM' } as const;
export type PaidPlan = keyof typeof priceEnv;

export function priceFor(plan: string): string | undefined {
  return plan in priceEnv ? process.env[priceEnv[plan as PaidPlan]] : undefined;
}

export function planFor(priceId: string): PaidPlan | undefined {
  return (Object.keys(priceEnv) as PaidPlan[]).find((p) => process.env[priceEnv[p]] === priceId);
}
