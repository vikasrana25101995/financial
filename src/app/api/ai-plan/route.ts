import { NextResponse } from 'next/server';
import { generateAIPlanInsights, generateAIAffordabilityExplanation } from '@/lib/ai-financial-advisor';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, plan, ctx, evaluation, currency } = body;

    if (action === 'plan_insights' && plan && ctx) {
      const insights = await generateAIPlanInsights(plan, ctx, currency || 'INR');
      return NextResponse.json({ success: true, data: insights });
    }

    if (action === 'affordability_explanation' && evaluation) {
      const explanation = await generateAIAffordabilityExplanation(evaluation, currency || 'INR');
      return NextResponse.json({ success: true, data: { explanation } });
    }

    return NextResponse.json({ success: false, error: 'Invalid action or missing parameters' }, { status: 400 });
  } catch (error: any) {
    console.error('API ai-plan error:', error);
    return NextResponse.json({ success: false, error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
