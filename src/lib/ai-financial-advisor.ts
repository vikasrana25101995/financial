import { SixWeekPlanResult, AffordabilityResult, FinancialContext } from './financial-engine';

export async function generateAIPlanInsights(
  plan: SixWeekPlanResult,
  ctx: FinancialContext,
  currency: string = 'INR',
  ai = true // false: rule-based text only (over the monthly AI limit)
): Promise<{ strategicSummary: string; weeklyTactics: string[]; topRecommendation: string }> {
  const apiKey = ai ? process.env.OPENAI_API_KEY : undefined;

  if (apiKey) {
    try {
      const prompt = `You are a world-class certified financial planner reviewing a user's 6-week money plan.
Financial Numbers:
- Projected 6-Week Income: ${currency} ${plan.summary.totalProjectedIncome}
- Projected 6-Week Fixed Bills: ${currency} ${plan.summary.totalFixedCommitments}
- Recommended 6-Week Target Savings: ${currency} ${plan.summary.totalRecommendedSavings}
- Recommended Weekly Safe Discretionary Spend: ${currency} ${plan.summary.weeklySafeSpendAverage}
- Health Score: ${plan.summary.healthScore}/100
- Active Savings Goals: ${ctx.savingsGoals?.map(g => `${g.name} (${currency}${g.current_saved}/${currency}${g.target_amount})`).join(', ') || 'None'}
- Planned Future Purchases: ${ctx.futurePurchases?.map(p => `${p.name} (${currency}${p.expected_amount})`).join(', ') || 'None'}

Provide a structured, encouraging, concise JSON response with:
1. "strategicSummary": A 2-sentence overarching financial strategy for the next 6 weeks.
2. "weeklyTactics": An array of 6 distinct bullet points (one actionable tip for each of the 6 weeks).
3. "topRecommendation": A single high-impact piece of advice for this user.

Output strictly valid JSON with keys: "strategicSummary", "weeklyTactics", "topRecommendation". No markdown around the JSON.`;

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7,
          response_format: { type: 'json_object' }
        })
      });

      if (res.ok) {
        const json = await res.json();
        const content = JSON.parse(json.choices[0].message.content);
        return {
          strategicSummary: content.strategicSummary,
          weeklyTactics: content.weeklyTactics || [],
          topRecommendation: content.topRecommendation
        };
      }
    } catch (e) {
      console.warn('OpenAI API call failed, using intelligent deterministic fallback', e);
    }
  }

  // Deterministic Intelligent Fallback
  const safeSpend = plan.summary.weeklySafeSpendAverage;
  const savingsTotal = plan.summary.totalRecommendedSavings;
  const fixedRatio = Math.round((plan.summary.totalFixedCommitments / (plan.summary.totalProjectedIncome || 1)) * 100);

  return {
    strategicSummary: `Your 6-week roadmap keeps fixed obligations at ${fixedRatio}% of income while securing ${currency} ${savingsTotal.toLocaleString()} into your savings reserves. Maintaining your weekly discretionary cap of ${currency} ${safeSpend.toLocaleString()} guarantees positive net liquidity throughout all 6 weeks.`,
    weeklyTactics: [
      `Week 1: Front-load fixed bill clearances and set your baseline spending limit at ${currency} ${safeSpend}.`,
      `Week 2: Track mid-week micro-transactions (coffee, dining) to prevent early budget leakage.`,
      `Week 3: Automate your scheduled ${currency} ${Math.round(savingsTotal / 6)} savings transfer to lock in progress.`,
      `Week 4: Review active subscriptions and cancel unused recurring digital services.`,
      `Week 5: Prep for upcoming month-end commitments; preserve at least 25% of your buffer.`,
      `Week 6: Milestone reached! Review surplus balance and allocate overflow to your priority savings goal.`
    ],
    topRecommendation: `Lock your weekly variable budget to ${currency} ${safeSpend}. By avoiding impulse purchases larger than ${currency} ${Math.round(safeSpend * 0.5)}, you'll reach your financial goals ahead of schedule.`
  };
}

export async function generateAIAffordabilityExplanation(
  evaluation: AffordabilityResult,
  currency: string = 'INR',
  ai = true
): Promise<string> {
  const apiKey = ai ? process.env.OPENAI_API_KEY : undefined;

  if (apiKey) {
    try {
      const prompt = `You are a financial advisor explaining an affordability check for a user.
Purchase Details:
- Item: "${evaluation.itemName}"
- Price: ${currency} ${evaluation.price}
- Status: ${evaluation.status} (${evaluation.title})
- Safe Discretionary Pool: ${currency} ${evaluation.safeSpendCapacity}
- Remaining Buffer: ${currency} ${evaluation.remainingBufferAfterPurchase}
- Fixed Commitment Risk: ${evaluation.fixedCommitmentRisk ? 'Yes' : 'No'}

Write a friendly 2-sentence conversational explanation with actionable next steps for the user. Avoid boilerplate, be specific.`;

      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.7
        })
      });

      if (res.ok) {
        const json = await res.json();
        return json.choices[0].message.content.trim();
      }
    } catch (e) {
      console.warn('OpenAI explanation fallback used', e);
    }
  }

  // Fallback
  if (evaluation.status === 'GREEN') {
    return `You're in the clear! Buying ${evaluation.itemName} for ${currency} ${evaluation.price.toLocaleString()} leaves a comfortable ${currency} ${Math.round(evaluation.remainingBufferAfterPurchase).toLocaleString()} margin with all essential bills covered.`;
  }
  if (evaluation.status === 'YELLOW') {
    return `You have the cash for ${evaluation.itemName}, but it consumes most of your discretionary buffer. If you wait until next week or split it, you won't risk touching your emergency reserves.`;
  }
  return `Purchasing ${evaluation.itemName} right now would put pressure on your upcoming fixed commitments. Consider putting away ${currency} ${evaluation.recommendedAlternative?.recommendedSaveWeekly || 50}/week for ${evaluation.recommendedAlternative?.weeksNeeded || 4} weeks to buy it stress-free.`;
}
