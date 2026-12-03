import { db } from './supabase-server';

// Monthly OpenAI uses per plan. Why these numbers: requirements-ai-limits.md.
export type AiKind = 'snapshot' | 'voice' | 'text' | 'insights';
type Tier = 'Starter' | 'Pro' | 'Premium';

export const AI_LIMITS: Record<Tier, Record<AiKind, number>> = {
  Starter: { snapshot: 10, voice: 30, text: 100, insights: 0 },
  Pro: { snapshot: 60, voice: 150, text: 2000, insights: 100 },
  Premium: { snapshot: 200, voice: 400, text: 2000, insights: 300 },
};

const LABEL: Record<AiKind, string> = {
  snapshot: 'snapshots',
  voice: 'voice notes',
  text: 'message reads',
  insights: 'AI insights',
};

const UPGRADE: Record<Tier, string> = {
  Starter: 'Upgrade to Pro for more.',
  Pro: 'Upgrade to Premium for more.',
  Premium: 'It resets on the 1st of next month.',
};

export type QuotaResult = { ok: true } | { ok: false; message: string };

// Counts one use for this user; ok: false once this month's limit for their plan is used up.
export async function takeAiQuota(userId: string, kind: AiKind): Promise<QuotaResult> {
  const { data: profile } = await db.from('profiles').select('plan').eq('id', userId).maybeSingle();
  const tier: Tier = profile?.plan === 'Pro' || profile?.plan === 'Premium' ? profile.plan : 'Starter';
  const limit = AI_LIMITS[tier][kind];
  const message = `You've used all ${limit} ${LABEL[kind]} on the ${tier} plan this month. ${UPGRADE[tier]}`;
  if (limit <= 0) {
    return { ok: false, message: `${LABEL[kind][0].toUpperCase()}${LABEL[kind].slice(1)} aren't included in the ${tier} plan. ${UPGRADE[tier]}` };
  }

  const { data, error } = await db.rpc('use_ai_quota', { p_user: userId, p_kind: kind, p_limit: limit });
  if (error) {
    // Fail closed: no counting means no cap on OpenAI spend.
    console.error(`AI quota check failed (run supabase/postgres-schema.sql?): ${error.message}`);
    return { ok: false, message: 'AI features are unavailable right now. Try again later.' };
  }
  return data === true ? { ok: true } : { ok: false, message };
}
