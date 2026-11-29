'use client';

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  HelpCircle, 
  Calendar, 
  DollarSign, 
  TrendingUp, 
  ShieldCheck, 
  Plus, 
  Clock, 
  ArrowRight,
  RefreshCw
} from 'lucide-react';
import { getCompleteFinancialContext, addFuturePurchase } from '@/lib/db-actions';
import { evaluateAffordability, AffordabilityResult, FinancialContext } from '@/lib/financial-engine';
import { toast } from 'sonner';

export default function AffordabilityPage() {
  const [loading, setLoading] = useState(true);
  const [currency, setCurrency] = useState('INR');
  const [ctx, setCtx] = useState<FinancialContext | null>(null);

  // Form Inputs
  const [itemName, setItemName] = useState('Apple Vision Pro / New Laptop');
  const [price, setPrice] = useState<number>(850);
  const [targetDate, setTargetDate] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );

  // Evaluation & AI State
  const [evaluation, setEvaluation] = useState<AffordabilityResult | null>(null);
  const [aiAdvice, setAiAdvice] = useState<string>('');
  const [aiLoading, setAiLoading] = useState(false);
  const [savingWishlist, setSavingWishlist] = useState(false);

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

      const initialResult = evaluateAffordability(
        { name: itemName, price, targetDate },
        formattedCtx
      );
      setEvaluation(initialResult);
    } catch (err) {
      console.error('Failed to load affordability data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Re-run evaluation when price or name changes
  useEffect(() => {
    if (!ctx) return;
    const result = evaluateAffordability({ name: itemName, price, targetDate }, ctx);
    setEvaluation(result);
  }, [price, itemName, targetDate, ctx]);

  const handleFetchAiAdvice = async () => {
    if (!evaluation) return;
    try {
      setAiLoading(true);
      const res = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'affordability_explanation',
          evaluation,
          currency
        })
      });
      const data = await res.json();
      if (data.success && data.data?.explanation) {
        setAiAdvice(data.data.explanation);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveToWishlist = async () => {
    try {
      setSavingWishlist(true);
      await addFuturePurchase({
        name: itemName,
        expected_amount: price,
        target_date: targetDate,
        category: 'Planned Purchase',
        priority: evaluation?.status === 'GREEN' ? 'High' : 'Medium'
      });
      toast.success(`"${itemName}" added to your Future Purchases wishlist!`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save to wishlist');
    } finally {
      setSavingWishlist(false);
    }
  };

  const presetPrices = [150, 450, 900, 1800, 3500];

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const isGreen = evaluation?.status === 'GREEN';
  const isYellow = evaluation?.status === 'YELLOW';
  const isRed = evaluation?.status === 'RED';

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 text-primary text-sm font-semibold uppercase tracking-wider mb-1">
          <ShieldCheck className="h-4 w-4" />
          <span>Affordability Simulator</span>
        </div>
        <h1 className="text-3xl font-extrabold text-foreground tracking-tight">Can I Afford This?</h1>
        <p className="text-muted-foreground text-sm mt-1 max-w-2xl">
          Test any upcoming purchase against your real income, fixed bills, and savings reserves before spending.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Form: Purchase Inputs */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 shadow-sm space-y-5">
            <h2 className="text-lg font-bold border-b border-border pb-3">Test a Purchase</h2>
            
            {/* Item Name */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                What do you want to buy?
              </label>
              <input
                type="text"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g. New iPhone 16 Pro, Weekend Trip"
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-medium focus:border-primary outline-none"
              />
            </div>

            {/* Price Input & Presets */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                Price ({currency})
              </label>
              <div className="relative">
                <span className="absolute left-4 top-3 text-muted-foreground font-semibold">{currency}</span>
                <input
                  type="number"
                  value={price || ''}
                  onChange={(e) => setPrice(Math.max(0, Number(e.target.value)))}
                  placeholder="500"
                  className="w-full bg-background border border-border rounded-xl pl-14 pr-4 py-2.5 text-xl font-bold focus:border-primary outline-none"
                />
              </div>

              {/* Quick Presets */}
              <div className="flex flex-wrap gap-2 mt-3">
                {presetPrices.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPrice(p)}
                    className={`text-xs px-3 py-1.5 rounded-lg border transition-colors font-medium ${
                      price === p 
                        ? 'bg-primary text-primary-foreground border-primary' 
                        : 'border-border bg-muted/40 hover:bg-accent text-muted-foreground'
                    }`}
                  >
                    {currency} {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Target Purchase Date */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1.5">
                Planned Purchase Date
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-medium focus:border-primary outline-none"
              />
            </div>

            {/* Wishlist CTA */}
            <button
              type="button"
              onClick={handleSaveToWishlist}
              disabled={savingWishlist || price <= 0}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl border border-primary/40 bg-primary/5 hover:bg-primary/10 text-primary text-sm font-semibold transition-colors"
            >
              <Plus className="h-4 w-4" /> Save to Future Purchases Wishlist
            </button>
          </div>

          {/* Quick Cashflow Summary */}
          {evaluation && (
            <div className="bg-muted/30 border border-border rounded-2xl p-5 space-y-3">
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Your Baseline Capacity</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Monthly Net Income:</span>
                  <span className="font-semibold">{currency} {evaluation.breakdown.monthlyIncome.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fixed Bills & Commitments:</span>
                  <span className="font-semibold text-amber-500">{currency} {evaluation.breakdown.monthlyFixedCommitments.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Monthly Savings Allocation:</span>
                  <span className="font-semibold text-violet-500">{currency} {evaluation.breakdown.monthlySavingsAllocation.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span className="font-medium text-foreground">Safe Discretionary Pool:</span>
                  <span className="font-bold text-emerald-500">{currency} {evaluation.breakdown.monthlyDiscretionaryPool.toLocaleString()}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Section: Real-Time Affordability Verdict */}
        <div className="lg:col-span-7 space-y-6">
          {evaluation && (
            <div className={`border rounded-2xl p-6 sm:p-8 relative overflow-hidden shadow-lg transition-all ${
              isGreen 
                ? 'bg-emerald-500/10 border-emerald-500/30' 
                : isYellow 
                  ? 'bg-amber-500/10 border-amber-500/30' 
                  : 'bg-red-500/10 border-red-500/30'
            }`}>
              
              {/* Verdict Header Badge */}
              <div className="flex items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  {isGreen && (
                    <div className="p-3 bg-emerald-500 text-white rounded-2xl shadow-md shadow-emerald-500/30">
                      <CheckCircle2 className="h-8 w-8" />
                    </div>
                  )}
                  {isYellow && (
                    <div className="p-3 bg-amber-500 text-white rounded-2xl shadow-md shadow-amber-500/30">
                      <AlertTriangle className="h-8 w-8" />
                    </div>
                  )}
                  {isRed && (
                    <div className="p-3 bg-red-500 text-white rounded-2xl shadow-md shadow-red-500/30">
                      <XCircle className="h-8 w-8" />
                    </div>
                  )}
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                      isGreen ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300' :
                      isYellow ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300' :
                      'bg-red-500/20 text-red-600 dark:text-red-300'
                    }`}>
                      {evaluation.status} LIGHT
                    </span>
                    <h2 className="text-2xl font-extrabold text-foreground mt-1">
                      {evaluation.title}
                    </h2>
                  </div>
                </div>

                {/* Score Dial */}
                <div className="text-right">
                  <span className="text-2xl font-black">{evaluation.score}</span>
                  <span className="text-xs text-muted-foreground block">/ 100 Score</span>
                </div>
              </div>

              {/* Mathematical Verdict Reason */}
              <p className="text-base text-foreground/90 leading-relaxed font-medium mt-2">
                {evaluation.verdict}
              </p>

              {/* Impact Breakdown Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6">
                <div className="p-3 bg-background/80 rounded-xl border border-border/80 text-center">
                  <span className="text-xs text-muted-foreground block">Item Price</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block">
                    {currency} {evaluation.price.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 bg-background/80 rounded-xl border border-border/80 text-center">
                  <span className="text-xs text-muted-foreground block">Surplus After</span>
                  <span className="text-base font-bold text-foreground mt-0.5 block">
                    {currency} {evaluation.remainingBufferAfterPurchase.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 col-span-2 sm:col-span-1 bg-background/80 rounded-xl border border-border/80 text-center">
                  <span className="text-xs text-muted-foreground block">Safety Margin</span>
                  <span className={`text-base font-bold mt-0.5 block ${
                    isGreen ? 'text-emerald-500' : isYellow ? 'text-amber-500' : 'text-red-500'
                  }`}>
                    {evaluation.bufferPercentage}%
                  </span>
                </div>
              </div>

              {/* Smart Alternative Recommendation if not Green */}
              {evaluation.recommendedAlternative && (
                <div className="mt-6 p-4 rounded-xl bg-background/90 border border-border space-y-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                    <Clock className="h-4 w-4" />
                    <span>Recommended Safe Timeline</span>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Instead of buying today, save <strong>{currency} {evaluation.recommendedAlternative.recommendedSaveWeekly}/week</strong> for <strong>{evaluation.recommendedAlternative.weeksNeeded} weeks</strong>. You can safely buy this guilt-free by <strong>{evaluation.recommendedAlternative.recommendedDate}</strong> without touching your emergency reserves.
                  </p>
                </div>
              )}

              {/* AI Strategic Advice Section */}
              <div className="mt-6 pt-6 border-t border-border/60">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary" />
                    <span>AI Spending Advice</span>
                  </div>
                  {!aiAdvice && (
                    <button
                      type="button"
                      onClick={handleFetchAiAdvice}
                      disabled={aiLoading}
                      className="text-xs font-semibold text-primary hover:underline flex items-center gap-1"
                    >
                      {aiLoading ? <RefreshCw className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                      {aiLoading ? 'Analyzing...' : 'Get AI Advice'}
                    </button>
                  )}
                </div>

                {aiAdvice ? (
                  <p className="text-xs text-muted-foreground bg-background/80 p-3 rounded-lg border border-border/80 leading-relaxed italic">
                    "{aiAdvice}"
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground italic">
                    Click "Get AI Advice" for personalized tips on how to fit this purchase into your budget.
                  </p>
                )}
              </div>

            </div>
          )}
        </div>

      </div>
    </div>
  );
}
