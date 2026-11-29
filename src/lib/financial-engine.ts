export interface FinancialContext {
  incomes: Array<{ id?: string; title?: string; name?: string; amount: number; frequency?: string; date?: string }>;
  expenses: Array<{ id?: string; name?: string; amount: number; category?: string; date: string }>;
  recurringExpenses: Array<{ id?: string; name: string; amount: number; frequency?: string; due_date?: string | number }>;
  emis: Array<{ id?: string; loan_name?: string; name?: string; monthly_emi: number; status?: string }>;
  subscriptions: Array<{ id?: string; service_name?: string; name?: string; monthly_cost: number; billing_cycle?: string }>;
  savingsGoals: Array<{ id?: string; name: string; target_amount: number; current_saved: number; target_date?: string }>;
  futurePurchases: Array<{ id?: string; name: string; expected_amount: number; target_date?: string; category?: string; priority?: string }>;
}

export interface AffordabilityResult {
  status: 'GREEN' | 'YELLOW' | 'RED';
  title: string;
  verdict: string;
  score: number; // 0 - 100
  price: number;
  itemName: string;
  targetDate?: string;
  safeSpendCapacity: number;
  remainingBufferAfterPurchase: number;
  bufferPercentage: number;
  fixedCommitmentRisk: boolean;
  savingsImpactAmount: number;
  recommendedAlternative?: {
    recommendedSaveWeekly: number;
    recommendedDate: string;
    weeksNeeded: number;
  };
  breakdown: {
    monthlyIncome: number;
    monthlyFixedCommitments: number;
    monthlySavingsAllocation: number;
    monthlyDiscretionaryPool: number;
    weeklyDiscretionaryAllowance: number;
  };
  aiAdviceSnippet?: string;
}

export interface WeekPlan {
  weekNumber: number;
  label: string;
  startDate: string;
  endDate: string;
  projectedIncome: number;
  fixedCommitments: number;
  recommendedSavings: number;
  recommendedDiscretionarySpend: number;
  plannedPurchases: Array<{ name: string; amount: number }>;
  projectedEndBalance: number;
  statusHealth: 'healthy' | 'tight' | 'critical';
  focusTip: string;
}

export interface SixWeekPlanResult {
  summary: {
    totalProjectedIncome: number;
    totalFixedCommitments: number;
    totalRecommendedSavings: number;
    totalDiscretionaryBudget: number;
    weeklySafeSpendAverage: number;
    healthScore: number;
  };
  weeks: WeekPlan[];
  aiStrategicInsights?: string[];
}

/**
 * Calculates standardized monthly values for all cashflow streams.
 */
export function calculateMonthlyAggregates(ctx: FinancialContext) {
  // 1. Monthly Income (Normalize different frequencies)
  const monthlyIncome = (ctx.incomes || []).reduce((sum, inc) => {
    const amt = Number(inc.amount) || 0;
    const freq = (inc.frequency || 'Monthly').toLowerCase();
    if (freq === 'weekly') return sum + amt * 4.33;
    if (freq === 'bi-weekly' || freq === 'biweekly') return sum + amt * 2.16;
    if (freq === 'yearly' || freq === 'annual') return sum + amt / 12;
    return sum + amt;
  }, 0);

  // 2. Fixed Commitments (Recurring expenses + EMIs + Subscriptions)
  const recurringTotal = (ctx.recurringExpenses || []).reduce((sum, item) => {
    const amt = Number(item.amount) || 0;
    const freq = (item.frequency || 'Monthly').toLowerCase();
    if (freq === 'yearly' || freq === 'annual') return sum + amt / 12;
    if (freq === 'weekly') return sum + amt * 4.33;
    return sum + amt;
  }, 0);

  const emiTotal = (ctx.emis || [])
    .filter(e => (e.status || 'Active').toLowerCase() === 'active')
    .reduce((sum, e) => sum + (Number(e.monthly_emi) || 0), 0);

  const subsTotal = (ctx.subscriptions || []).reduce((sum, s) => {
    const amt = Number(s.monthly_cost) || 0;
    const cycle = (s.billing_cycle || 'Monthly').toLowerCase();
    if (cycle === 'yearly' || cycle === 'annual') return sum + amt / 12;
    return sum + amt;
  }, 0);

  const monthlyFixedCommitments = recurringTotal + emiTotal + subsTotal;

  // 3. Savings Goal Target Monthly Allocation (Default 15-20% or based on goal deadlines)
  const activeGoals = (ctx.savingsGoals || []).filter(g => {
    const target = Number(g.target_amount) || 0;
    const saved = Number(g.current_saved) || 0;
    return saved < target;
  });

  let calculatedSavingsTarget = 0;
  if (activeGoals.length > 0) {
    // Calculate required monthly contribution for goals
    calculatedSavingsTarget = activeGoals.reduce((sum, g) => {
      const remaining = Math.max(0, (Number(g.target_amount) || 0) - (Number(g.current_saved) || 0));
      if (!g.target_date) return sum + remaining / 12; // default 12 months horizon
      const diffMonths = Math.max(1, (new Date(g.target_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24 * 30.4));
      return sum + remaining / diffMonths;
    }, 0);
  } else {
    // Standard baseline 15% rule
    calculatedSavingsTarget = monthlyIncome * 0.15;
  }

  // Ensure savings goal target doesn't exceed 35% of income to leave living buffer
  const monthlySavingsAllocation = Math.min(calculatedSavingsTarget, Math.max(0, monthlyIncome * 0.35));

  // 4. Safe Discretionary Pool
  const monthlyDiscretionaryPool = Math.max(0, monthlyIncome - monthlyFixedCommitments - monthlySavingsAllocation);
  const weeklyDiscretionaryAllowance = Math.round(monthlyDiscretionaryPool / 4.33);

  return {
    monthlyIncome,
    monthlyFixedCommitments,
    monthlySavingsAllocation,
    monthlyDiscretionaryPool,
    weeklyDiscretionaryAllowance,
    totalSavedInGoals: (ctx.savingsGoals || []).reduce((sum, g) => sum + (Number(g.current_saved) || 0), 0),
  };
}

/**
 * "Can I Afford This?" Affordability Evaluation Engine
 */
export function evaluateAffordability(
  item: { name: string; price: number; targetDate?: string },
  ctx: FinancialContext
): AffordabilityResult {
  const price = Math.max(0, Number(item.price) || 0);
  const itemName = item.name.trim() || 'Planned Purchase';
  const aggregates = calculateMonthlyAggregates(ctx);

  const {
    monthlyIncome,
    monthlyFixedCommitments,
    monthlySavingsAllocation,
    monthlyDiscretionaryPool,
    weeklyDiscretionaryAllowance
  } = aggregates;

  // Total current liquid buffer available this month
  const availableLiquidBuffer = monthlyDiscretionaryPool;
  const remainingBufferAfterPurchase = availableLiquidBuffer - price;
  const bufferPercentage = monthlyDiscretionaryPool > 0
    ? Math.round((remainingBufferAfterPurchase / monthlyDiscretionaryPool) * 100)
    : 0;

  let status: 'GREEN' | 'YELLOW' | 'RED' = 'GREEN';
  let title = 'Safely Affordable';
  let verdict = '';
  let score = 100;
  let fixedCommitmentRisk = false;
  let savingsImpactAmount = 0;

  // 1. Red Condition: Exceeds total monthly discretionary pool + savings, or unfunds bills
  if (price > monthlyDiscretionaryPool + monthlySavingsAllocation || monthlyIncome <= monthlyFixedCommitments) {
    status = 'RED';
    title = 'Cannot Safely Afford Right Now';
    score = Math.max(10, Math.round(30 - (price / (monthlyIncome || 1)) * 30));
    fixedCommitmentRisk = price > monthlyIncome - monthlyFixedCommitments;
    verdict = fixedCommitmentRisk
      ? `This purchase of $${price.toLocaleString()} exceeds your safe surplus and risks leaving essential bills (rent/EMIs) unfunded.`
      : `Buying this today requires pulling funds away from your essential survival margin and emergency reserves.`;
  }
  // 2. Yellow Condition: Exceeds safe discretionary pool alone (requires tapping savings) OR leaves < 15% buffer
  else if (price > monthlyDiscretionaryPool || bufferPercentage < 15) {
    status = 'YELLOW';
    title = 'Affordable with Caution (Stretch)';
    savingsImpactAmount = Math.max(0, price - monthlyDiscretionaryPool);
    score = Math.max(45, Math.min(75, 50 + bufferPercentage / 2));
    verdict = savingsImpactAmount > 0
      ? `You can buy this, but it will consume your entire monthly discretionary pool and pull $${Math.round(savingsImpactAmount).toLocaleString()} from your monthly savings allocation.`
      : `You can afford this, but it leaves only a small $${Math.round(remainingBufferAfterPurchase).toLocaleString()} (${bufferPercentage}%) cushion for unexpected everyday costs.`;
  }
  // 3. Green Condition: Comfortably fits in discretionary pool with >= 15% safety buffer
  else {
    status = 'GREEN';
    title = 'Safe to Buy! Green Light';
    score = Math.min(100, Math.round(75 + bufferPercentage * 0.25));
    verdict = `This fits smoothly inside your monthly discretionary allowance. You'll still have $${Math.round(remainingBufferAfterPurchase).toLocaleString()} left over for weekly spending with all savings and bills 100% funded.`;
  }

  // Calculate recommended smart alternative if Yellow or Red
  let recommendedAlternative: AffordabilityResult['recommendedAlternative'] = undefined;
  if (status !== 'GREEN' && weeklyDiscretionaryAllowance > 0) {
    // Recommend dedicating 30-40% of weekly discretionary allowance towards this item
    const weeklySavePortion = Math.max(20, Math.round(weeklyDiscretionaryAllowance * 0.4));
    const weeksNeeded = Math.ceil(price / weeklySavePortion);
    const targetDateObj = new Date();
    targetDateObj.setDate(targetDateObj.getDate() + weeksNeeded * 7);

    recommendedAlternative = {
      recommendedSaveWeekly: weeklySavePortion,
      weeksNeeded,
      recommendedDate: targetDateObj.toISOString().split('T')[0]
    };
  }

  return {
    status,
    title,
    verdict,
    score,
    price,
    itemName,
    targetDate: item.targetDate,
    safeSpendCapacity: monthlyDiscretionaryPool,
    remainingBufferAfterPurchase: Math.max(0, remainingBufferAfterPurchase),
    bufferPercentage: Math.max(0, bufferPercentage),
    fixedCommitmentRisk,
    savingsImpactAmount,
    recommendedAlternative,
    breakdown: aggregates
  };
}

/**
 * 6-Week Money Plan Generator
 */
export function generateSixWeekPlan(ctx: FinancialContext): SixWeekPlanResult {
  const aggregates = calculateMonthlyAggregates(ctx);
  const now = new Date();
  const weeks: WeekPlan[] = [];

  const weeklyIncomeBase = Math.round(aggregates.monthlyIncome / 4.33);
  const weeklyFixedBase = Math.round(aggregates.monthlyFixedCommitments / 4.33);
  const weeklySavingsBase = Math.round(aggregates.monthlySavingsAllocation / 4.33);
  const weeklySafeSpend = Math.round(aggregates.weeklyDiscretionaryAllowance);

  let runningBalance = aggregates.totalSavedInGoals + (aggregates.monthlyDiscretionaryPool * 0.5);

  for (let i = 1; i <= 6; i++) {
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() + (i - 1) * 7);
    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);

    const weekStartStr = weekStart.toISOString().split('T')[0];
    const weekEndStr = weekEnd.toISOString().split('T')[0];

    // Check for any future purchases scheduled in this specific week
    const scheduledPurchases = (ctx.futurePurchases || []).filter(fp => {
      if (!fp.target_date) return false;
      return fp.target_date >= weekStartStr && fp.target_date <= weekEndStr;
    }).map(fp => ({ name: fp.name, amount: Number(fp.expected_amount) || 0 }));

    const totalPlannedPurchasesThisWeek = scheduledPurchases.reduce((acc, p) => acc + p.amount, 0);

    // Dynamic distribution across weeks
    let weekFixed = weeklyFixedBase;
    if (i === 1) weekFixed = Math.round(weeklyFixedBase * 1.3);
    else if (i === 4) weekFixed = Math.round(weeklyFixedBase * 1.1);
    else weekFixed = Math.round(weeklyFixedBase * 0.85);

    const weekIncome = weeklyIncomeBase;
    const weekSavings = weeklySavingsBase;
    const safeDiscretionary = Math.max(0, weeklySafeSpend);

    runningBalance += (weekIncome - weekFixed - weekSavings - safeDiscretionary - totalPlannedPurchasesThisWeek);

    let statusHealth: WeekPlan['statusHealth'] = 'healthy';
    if (runningBalance < weeklySafeSpend * 0.5 || totalPlannedPurchasesThisWeek > weeklySafeSpend * 1.5) {
      statusHealth = 'critical';
    } else if (runningBalance < weeklySafeSpend * 1.2 || weekFixed > weeklyIncomeBase * 0.6) {
      statusHealth = 'tight';
    }

    const tips = [
      'Focus on keeping daily discretionary spend within your safe limit.',
      'Major fixed bills are scheduled; preserve your cash buffer.',
      'Great week to deposit your scheduled savings contribution.',
      'Mid-cycle check: Review your transaction log to avoid budget drift.',
      'Upcoming month preparation: Ensure recurring renewals are accounted for.',
      'Wrap up the 6-week milestone and celebrate meeting your target savings!'
    ];

    weeks.push({
      weekNumber: i,
      label: `Week ${i}`,
      startDate: weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      endDate: weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      projectedIncome: weekIncome,
      fixedCommitments: weekFixed,
      recommendedSavings: weekSavings,
      recommendedDiscretionarySpend: safeDiscretionary,
      plannedPurchases: scheduledPurchases,
      projectedEndBalance: Math.max(0, Math.round(runningBalance)),
      statusHealth,
      focusTip: tips[i - 1]
    });
  }

  const totalProjectedIncome = weeks.reduce((s, w) => s + w.projectedIncome, 0);
  const totalFixedCommitments = weeks.reduce((s, w) => s + w.fixedCommitments, 0);
  const totalRecommendedSavings = weeks.reduce((s, w) => s + w.recommendedSavings, 0);
  const totalDiscretionaryBudget = weeks.reduce((s, w) => s + w.recommendedDiscretionarySpend, 0);

  const healthScore = aggregates.monthlyIncome > 0
    ? Math.min(100, Math.max(30, Math.round(
        ((aggregates.monthlyIncome - aggregates.monthlyFixedCommitments) / aggregates.monthlyIncome) * 60 +
        (aggregates.monthlySavingsAllocation / aggregates.monthlyIncome) * 40
      )))
    : 50;

  return {
    summary: {
      totalProjectedIncome,
      totalFixedCommitments,
      totalRecommendedSavings,
      totalDiscretionaryBudget,
      weeklySafeSpendAverage: weeklySafeSpend,
      healthScore
    },
    weeks
  };
}
