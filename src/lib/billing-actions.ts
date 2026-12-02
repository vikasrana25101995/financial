'use server';

import { db, q } from './supabase-server';
import { getAuthenticatedUserId } from './auth-actions';
import { rzp, razorpayKeyId, razorpayPlanFor, planForRazorpay, syncPlan, PAYING, type Billing } from './razorpay';
import { PRICING_TIERS } from '@/components/Profile/CORE/constants';

async function account() {
  const userId = await getAuthenticatedUserId();
  if (!userId) throw new Error('Please sign in first.');
  // .single() errors when the row is missing, so a returned row is never null.
  const row = (await q(
    db
      .from('profiles')
      .select('full_name, razorpay_subscription_id')
      .eq('id', userId)
      .single<{ full_name: string | null; razorpay_subscription_id: string | null }>(),
  ))!;
  // Razorpay answers 404 (or 400 for a malformed id) for a subscription it doesn't know, e.g. a
  // test-mode one once the site uses live keys. Treat that as no subscription; other failures
  // (network, auth) still throw.
  const current = row.razorpay_subscription_id
    ? await rzp(`/subscriptions/${row.razorpay_subscription_id}`).catch((e: { status?: number }) => {
        if (e.status === 404 || e.status === 400) return null;
        throw e;
      })
    : null;
  return { userId, name: row.full_name, live: current && PAYING.includes(current.status) ? current : null };
}

// Higher tier = later in PRICING_TIERS (Starter < Pro < Premium).
const rank = (plan?: string) => PRICING_TIERS.findIndex((t) => t.id === plan);

export type CheckoutResult =
  | { kind: 'checkout'; keyId: string; subscriptionId: string; name: string; email: string }
  | { kind: 'changed'; message: string };

// New subscribers get a Razorpay subscription to pay in the checkout popup. Existing
// subscribers are moved to the new plan: a higher tier now; a lower tier or a change of
// billing period at the next billing date, so nobody loses time they already paid for.
export async function startCheckout(plan: string, billing: Billing = 'monthly'): Promise<CheckoutResult> {
  const planId = razorpayPlanFor(plan, billing);
  if (!planId) throw new Error('Unknown plan.');
  const { userId, name, live } = await account();

  if (live) {
    const { plan_id: currentPlanId } = live;
    if (currentPlanId === planId) return { kind: 'changed', message: 'You are already on this plan.' };
    const upgrade = rank(plan) > rank(planForRazorpay(currentPlanId));
    await rzp(`/subscriptions/${live.id}`, 'PATCH', { plan_id: planId, schedule_change_at: upgrade ? 'now' : 'cycle_end' });
    await syncPlan(live.id);
    return {
      kind: 'changed',
      message: upgrade ? `Upgraded to ${plan}.` : `You'll move to ${plan} on your next billing date.`,
    };
  }

  // ponytail: 10 years of cycles stands in for "until cancelled"; Razorpay needs a count.
  const total_count = billing === 'yearly' ? 10 : 120;
  const sub = await rzp('/subscriptions', 'POST', { plan_id: planId, total_count, notes: { user_id: userId } });
  await q(db.from('profiles').update({ razorpay_subscription_id: sub.id }).eq('id', userId));
  const { data } = await db.auth.admin.getUserById(userId);
  return { kind: 'checkout', keyId: razorpayKeyId(), subscriptionId: sub.id, name: name ?? '', email: data.user?.email ?? '' };
}

// Cancels at the end of the paid period, so the user keeps the plan they paid for until then.
export async function cancelPlan(): Promise<string> {
  const { live } = await account();
  if (!live) return 'You have no active subscription.';
  await rzp(`/subscriptions/${live.id}/cancel`, 'POST', { cancel_at_cycle_end: live.status === 'active' });
  await syncPlan(live.id);
  return live.status === 'active'
    ? 'Subscription cancelled. You keep your plan until the end of this billing period.'
    : 'Subscription cancelled.';
}

// Called after the checkout popup reports success, so the plan updates without waiting for
// the webhook. Safe to call any time: it only copies Razorpay's own status.
export async function refreshPlan(): Promise<void> {
  const userId = await getAuthenticatedUserId();
  if (!userId) return;
  const row = await q(
    db.from('profiles').select('razorpay_subscription_id').eq('id', userId).single<{ razorpay_subscription_id: string | null }>(),
  );
  if (row?.razorpay_subscription_id) await syncPlan(row.razorpay_subscription_id);
}
