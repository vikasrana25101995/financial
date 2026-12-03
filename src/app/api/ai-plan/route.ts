import { NextResponse } from 'next/server';
import { generateAIPlanInsights, generateAIAffordabilityExplanation } from '@/lib/ai-financial-advisor';
import { getAuthenticatedUserId } from '@/lib/auth-actions';
import { takeAiQuota } from '@/lib/ai-limits';

export async function POST(request: Request) {
  try {
    const userId = await getAuthenticatedUserId();
    if (!userId) {
      return NextResponse.json({ success: false, error: 'Sign in to get AI insights' }, { status: 401 });
    }
    const body = await request.json();
    const { action, plan, ctx, evaluation, currency } = body;
    const valid = (action === 'plan_insights' && plan && ctx) || (action === 'affordability_explanation' && evaluation);
    // Over the monthly limit: the rule-based text instead of OpenAI.
    const ai = valid ? (await takeAiQuota(userId, 'insights')).ok : false;

    if (action === 'plan_insights' && plan && ctx) {
      const insights = await generateAIPlanInsights(plan, ctx, currency || 'INR', ai);
      return NextResponse.json({ success: true, data: insights });
    }

    if (action === 'affordability_explanation' && evaluation) {
      const explanation = await generateAIAffordabilityExplanation(evaluation, currency || 'INR', ai);
      return NextResponse.json({ success: true, data: { explanation } });
    }

    return NextResponse.json({ success: false, error: 'Invalid action or missing parameters' }, { status: 400 });
  } catch (error: any) {
    console.error('API ai-plan error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
