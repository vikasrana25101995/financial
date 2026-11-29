'use client';

import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  CheckCircle, 
  AlertCircle, 
  Zap, 
  ArrowRight, 
  Save, 
  RefreshCw,
  Wallet,
  PiggyBank,
  ShoppingBag,
  DollarSign,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { getCompleteFinancialContext, saveFinancialPlan, getLatestFinancialPlan } from '@/lib/db-actions';
import { generateSixWeekPlan, SixWeekPlanResult, FinancialContext, WeekPlan } from '@/lib/financial-engine';
import { toast } from 'sonner';

export default function SixWeekPlanPage() {
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState('INR');
  const [ctx, setCtx] = useState<FinancialContext | null>(null);
  const [planResult, setPlanResult] = useState<SixWeekPlanResult | null>(null);
  
  // AI Insights State
  const [aiInsights, setAiInsights] = useState<{
    strategicSummary: string;
    weeklyTactics: string[];
    topRecommendation: string;
  } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [savingPlan, setSavingPlan] = useState(false);
  const [expandedWeek, setExpandedWeek] = useState<number | null>(1);

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getCompleteFinancialContext();
      setCurrency(data.profile?.currency || 'INR');

      const formattedCtx: FinancialContext = {
        incomes: data.incomes,
        expenses: data.expenses,
        recurringExpenses: data.recurringExpenses,
        emis: data.emis,
        subscriptions: data.subscriptions,
        savingsGoals: data.savingsGoals,
        futurePurchases: data.futurePurchases
      };
      setCtx(formattedCtx);

      const generated = generateSixWeekPlan(formattedCtx);
      setPlanResult(generated);

      // Check if there is a cached plan with AI insights
      const cached = await getLatestFinancialPlan();
      if (cached && cached.ai_summary) {
        try {
          const parsed = JSON.parse(cached.ai_summary);
          setAiInsights(parsed);
        } catch {
          // Ignore
        }
      }
    } catch (err) {
      console.error('Failed to load 6-week plan data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleGenerateAI = async () => {
    if (!planResult || !ctx) return;
    try {
      setAiLoading(true);
      const res = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'plan_insights',
          plan: planResult,
          ctx,
          currency
        })
      });
      const data = await res.json();
      if (data.success && data.data) {
        setAiInsights(data.data);
        // Automatically save snapshot to DB
        await saveFinancialPlan(planResult, JSON.stringify(data.data));
        toast.success('AI Strategy updated and plan saved!');
      }
    } catch (err) {
      console.error(err);
      toast.error('Failed to generate AI insights');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveSnapshot = async () => {
    if (!planResult) return;
    try {
      setSavingPlan(true);
      await saveFinancialPlan(planResult, aiInsights ? JSON.stringify(aiInsights) : '');
      toast.success('6-Week Plan snapshot saved to your account!');
    } catch (err: any) {
      toast.error(err.message || 'Failed to save snapshot');
    } finally {
      setSavingPlan(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-1">
            <Calendar className="h-4 w-4" />
            <span>Personalized Cashflow Forecast</span>
          </div>
          <h1 className="text-3xl font-extrabold text-foreground tracking-tight">6-Week Money Plan</h1>
          <p className="text-muted-foreground text-sm mt-1">
            A forward-looking spending allowance designed to keep your bills covered and savings on track.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleGenerateAI}
            disabled={aiLoading}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 shadow-md transition-all"
          >
            {aiLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {aiLoading ? 'Generating AI Strategy...' : 'AI Strategy & Advice'}
          </button>

          <button
            type="button"
            onClick={handleSaveSnapshot}
            disabled={savingPlan}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-accent text-sm font-medium transition-colors"
          >
            <Save className="h-4 w-4 text-muted-foreground" />
            Save Snapshot
          </button>
        </div>
      </div>

      {/* Top Aggregates Summary Cards */}
      {planResult && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Weekly Safe Spend</span>
            <span className="text-2xl font-black text-emerald-500 mt-1 block">
              {currency} {planResult.summary.weeklySafeSpendAverage.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground mt-1 block">Max variable allowance/week</span>
          </div>

          <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">6-Week Income</span>
            <span className="text-2xl font-black text-foreground mt-1 block">
              {currency} {planResult.summary.totalProjectedIncome.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground mt-1 block">Projected total cash in</span>
          </div>

          <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Fixed Commitments</span>
            <span className="text-2xl font-black text-amber-500 mt-1 block">
              {currency} {planResult.summary.totalFixedCommitments.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground mt-1 block">Bills, EMIs, Subscriptions</span>
          </div>

          <div className="p-5 bg-card border border-border rounded-2xl shadow-sm">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">Target 6-Wk Savings</span>
            <span className="text-2xl font-black text-violet-500 mt-1 block">
              {currency} {planResult.summary.totalRecommendedSavings.toLocaleString()}
            </span>
            <span className="text-xs text-muted-foreground mt-1 block">Allocated to your goals</span>
          </div>
        </div>
      )}

      {/* AI Strategy Spotlight Card (if generated) */}
      {aiInsights && (
        <div className="p-6 rounded-2xl border border-primary/30 bg-gradient-to-br from-primary/5 via-background to-violet-500/5 shadow-md space-y-4">
          <div className="flex items-center gap-2.5 text-primary">
            <Sparkles className="h-5 w-5" />
            <h3 className="font-bold text-base">AI Strategic Overview</h3>
          </div>
          <p className="text-sm text-foreground/90 leading-relaxed font-medium">
            {aiInsights.strategicSummary}
          </p>

          <div className="p-4 bg-card/80 border border-border rounded-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 block mb-1">
              Top Recommendation
            </span>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {aiInsights.topRecommendation}
            </p>
          </div>
        </div>
      )}

      {/* Week-by-Week Breakdown Timeline */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-foreground">Week-by-Week Spending & Savings Timeline</h2>

        <div className="space-y-3">
          {planResult?.weeks.map((week) => {
            const isExpanded = expandedWeek === week.weekNumber;
            const tactic = aiInsights?.weeklyTactics?.[week.weekNumber - 1];

            return (
              <div 
                key={week.weekNumber}
                className="bg-card border border-border rounded-2xl overflow-hidden transition-all shadow-sm"
              >
                {/* Header Row */}
                <div 
                  onClick={() => setExpandedWeek(isExpanded ? null : week.weekNumber)}
                  className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 text-primary flex flex-col items-center justify-center font-bold">
                      <span className="text-xs uppercase leading-none">Wk</span>
                      <span className="text-lg leading-none mt-0.5">{week.weekNumber}</span>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-base text-foreground">{week.label}</span>
                        <span className="text-xs text-muted-foreground">({week.startDate} – {week.endDate})</span>
                      </div>
                      <span className="text-xs text-muted-foreground mt-0.5 block">{week.focusTip}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-6 self-end sm:self-center">
                    <div className="text-right">
                      <span className="text-xs text-muted-foreground block">Safe Spend Allowance</span>
                      <span className="text-base font-bold text-emerald-500">
                        {currency} {week.recommendedDiscretionarySpend.toLocaleString()}
                      </span>
                    </div>

                    <div className="text-right hidden md:block">
                      <span className="text-xs text-muted-foreground block">Ending Balance</span>
                      <span className="text-base font-bold text-foreground">
                        {currency} {week.projectedEndBalance.toLocaleString()}
                      </span>
                    </div>

                    <div className="p-1 rounded-full text-muted-foreground">
                      {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-5 pt-2 border-t border-border/60 bg-muted/10 space-y-4 animate-in fade-in duration-200">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                      <div className="p-3 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground block mb-0.5">Scheduled Income</span>
                        <span className="font-bold text-sm text-foreground">{currency} {week.projectedIncome.toLocaleString()}</span>
                      </div>
                      <div className="p-3 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground block mb-0.5">Fixed Bills Due</span>
                        <span className="font-bold text-sm text-amber-500">{currency} {week.fixedCommitments.toLocaleString()}</span>
                      </div>
                      <div className="p-3 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground block mb-0.5">Goal Contribution</span>
                        <span className="font-bold text-sm text-violet-500">{currency} {week.recommendedSavings.toLocaleString()}</span>
                      </div>
                      <div className="p-3 bg-card rounded-xl border border-border">
                        <span className="text-muted-foreground block mb-0.5">Safe Discretionary</span>
                        <span className="font-bold text-sm text-emerald-500">{currency} {week.recommendedDiscretionarySpend.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Planned Purchases in this week */}
                    {week.plannedPurchases.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-pink-500/10 border border-pink-500/20 flex items-center justify-between">
                        <div className="flex items-center gap-2 text-pink-600 dark:text-pink-400 font-semibold text-xs">
                          <ShoppingBag className="h-4 w-4" />
                          <span>Planned Purchase Scheduled: {week.plannedPurchases.map(p => p.name).join(', ')}</span>
                        </div>
                        <span className="text-xs font-bold text-pink-600 dark:text-pink-400">
                          {currency} {week.plannedPurchases.reduce((a, b) => a + b.amount, 0).toLocaleString()}
                        </span>
                      </div>
                    )}

                    {/* Weekly AI Tactic */}
                    {tactic && (
                      <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-xs text-muted-foreground flex items-center gap-2.5">
                        <Zap className="h-4 w-4 text-primary flex-shrink-0" />
                        <span><strong>AI Action Tip:</strong> {tactic}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}
