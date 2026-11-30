'use server';

import { db, q } from './supabase-server';
import { getAuthenticatedUserId } from './auth-actions';
import { rzp, razorpayKeyId, razorpayPlanFor, syncPlan, PAYING } from './razorpay';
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
  const current = row.razorpay_subscription_id ? await rzp(`/subscriptions/${row.razorpay_subscription_id}`) : null;
  return { userId, name: row.full_name, live: current && PAYING.includes(current.status) ? current : null };
}

const price = (plan: string) => PRICING_TIERS.find((t) => t.id === plan)?.priceMonthly ?? 0;

export type CheckoutResult =
  | { kind: 'checkout'; keyId: string; subscriptionId: string; name: string; email: string }
  | { kind: 'changed'; message: string };

// New subscribers get a Razorpay subscription to pay in the checkout popup. Existing
// subscribers are moved to the new plan: upgrades now, downgrades at the next billing date.
export async function startCheckout(plan: string): Promise<CheckoutResult> {
  const planId = razorpayPlanFor(plan);
  if (!planId) throw new Error('Unknown plan.');
  const { userId, name, live } = await account();

  if (live) {
    const { plan_id: currentPlanId } = live;
    if (currentPlanId === planId) return { kind: 'changed', message: 'You are already on this plan.' };
    const currentPlan = PRICING_TIERS.find((t) => razorpayPlanFor(t.id) === currentPlanId)?.id ?? '';
    const upgrade = price(plan) > price(currentPlan);
    await rzp(`/subscriptions/${live.id}`, 'PATCH', { plan_id: planId, schedule_change_at: upgrade ? 'now' : 'cycle_end' });
    await syncPlan(live.id);
    return {
      kind: 'changed',
      message: upgrade ? `Upgraded to ${plan}.` : `You'll move to ${plan} on your next billing date.`,
    };
  }

  // ponytail: 120 monthly cycles (10 years) stands in for "until cancelled"; Razorpay needs a count.
  const sub = await rzp('/subscriptions', 'POST', { plan_id: planId, total_count: 120, notes: { user_id: userId } });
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
