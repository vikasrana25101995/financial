'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  DollarSign, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles, 
  Calendar, 
  Plus, 
  Trash2, 
  Wallet, 
  PiggyBank, 
  ShoppingBag, 
  Scale,
  Zap
} from 'lucide-react';
import { saveOnboardingData } from '@/lib/db-actions';
import { toast } from 'sonner';
import confetti from 'canvas-confetti';

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Form State
  const [currency, setCurrency] = useState('INR');
  const [incomeList, setIncomeList] = useState([
    { title: 'Primary Salary', amount: 4500, frequency: 'Monthly', category: 'Salary' }
  ]);
  const [fixedExpenseList, setFixedExpenseList] = useState([
    { name: 'Rent / Mortgage', amount: 1200, category: 'Rent/Housing' },
    { name: 'Utilities & Internet', amount: 220, category: 'Bills & Utilities' },
    { name: 'Active Subscriptions', amount: 65, category: 'Subscriptions' }
  ]);
  const [goalsList, setGoalsList] = useState([
    { name: 'Emergency Fund', target_amount: 5000, current_saved: 1200, target_date: '2026-12-31' }
  ]);
  const [futurePurchase, setFuturePurchase] = useState({
    name: 'New Laptop / iPhone',
    expected_amount: 1100,
    target_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    category: 'Electronics'
  });

  // Calculations for quick preview
  const totalMonthlyIncome = incomeList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const totalFixedExpenses = fixedExpenseList.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const estimatedSavings = Math.round(totalMonthlyIncome * 0.2);
  const safeDiscretionaryPool = Math.max(0, totalMonthlyIncome - totalFixedExpenses - estimatedSavings);
  const safeWeeklySpend = Math.round(safeDiscretionaryPool / 4.33);

  const handleNext = () => {
    if (step === 1 && totalMonthlyIncome <= 0) {
      toast.error('Please enter at least one income source.');
      return;
    }
    setStep(prev => Math.min(prev + 1, 5));
  };

  const handleBack = () => {
    setStep(prev => Math.max(prev - 1, 1));
  };

  const handleComplete = async () => {
    try {
      setLoading(true);
      await saveOnboardingData({
        currency,
        incomes: incomeList,
        fixedExpenses: fixedExpenseList,
        goals: goalsList,
        futurePurchase: futurePurchase.expected_amount > 0 ? futurePurchase : undefined
      });

      confetti({
        particleCount: 120,
        spread: 70,
        origin: { y: 0.6 }
      });

      toast.success('Your MoneyPlan is ready!');
      setTimeout(() => {
        router.push('/six-week-plan');
      }, 1200);
    } catch (err: any) {
      toast.error(err.message || 'Failed to complete setup');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-center items-center py-10 px-4">
      <div className="w-full max-w-2xl bg-card border border-border/80 rounded-2xl shadow-2xl p-6 sm:p-10 relative overflow-hidden backdrop-blur-md">
        
        {/* Glow Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-500 via-primary to-violet-500" />

        {/* Progress Bar & Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs text-muted-foreground font-semibold uppercase tracking-wider mb-2">
            <span>MoneyPlan 3-Minute Setup</span>
            <span>Step {step} of 5</span>
          </div>
          <div className="w-full bg-muted rounded-full h-2 overflow-hidden flex">
            <div 
              className="bg-primary h-full transition-all duration-500 ease-out" 
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </div>
        </div>

        {/* Step 1: Income */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <div className="flex items-center gap-2.5 text-primary mb-1">
                <Wallet className="h-6 w-6" />
                <h2 className="text-2xl font-bold">What is your regular income?</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Enter your monthly salary, freelancing, or steady earnings to calculate your baseline cashflow.
              </p>
            </div>

            {/* Currency Selector */}
            <div className="flex items-center justify-between p-3 rounded-lg border border-border bg-muted/30">
              <span className="text-sm font-medium">Preferred Currency</span>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                aria-label="Preferred Currency"
                className="bg-card border border-border rounded-md px-3 py-1.5 text-sm font-medium focus:ring-2 focus:ring-primary outline-none"
              >
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="INR">INR (₹)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
              </select>
            </div>

            {/* Income Entries */}
            <div className="space-y-3">
              {incomeList.map((inc, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={inc.title}
                    onChange={(e) => {
                      const updated = [...incomeList];
                      updated[index].title = e.target.value;
                      setIncomeList(updated);
                    }}
                    placeholder="Income source (e.g. Salary)"
                    className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                  <div className="relative w-36">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-xs">{currency}</span>
                    <input
                      type="number"
                      value={inc.amount || ''}
                      onChange={(e) => {
                        const updated = [...incomeList];
                        updated[index].amount = Number(e.target.value);
                        setIncomeList(updated);
                      }}
                      placeholder="0"
                      className="w-full bg-background border border-border rounded-lg pl-8 pr-3 py-2 text-sm text-right font-medium focus:border-primary outline-none"
                    />
                  </div>
                  {incomeList.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setIncomeList(incomeList.filter((_, i) => i !== index))}
                      className="p-2 text-muted-foreground hover:text-destructive rounded-md"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                onClick={() => setIncomeList([...incomeList, { title: 'Side Income', amount: 500, frequency: 'Monthly', category: 'Other' }])}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Income Stream
              </button>
            </div>

            {/* Subtotal Banner */}
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex justify-between items-center">
              <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">Total Monthly Income</span>
              <span className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {currency} {totalMonthlyIncome.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Step 2: Fixed Commitments */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <div className="flex items-center gap-2.5 text-primary mb-1">
                <Scale className="h-6 w-6 text-amber-500" />
                <h2 className="text-2xl font-bold">Fixed Monthly Commitments</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                These are non-negotiable bills (Rent, utilities, loan EMIs, subscriptions) that must be paid first.
              </p>
            </div>

            <div className="space-y-3 max-h-[280px] overflow-y-auto pr-1">
              {fixedExpenseList.map((exp, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={exp.name}
                    onChange={(e) => {
                      const updated = [...fixedExpenseList];
                      updated[index].name = e.target.value;
                      setFixedExpenseList(updated);
                    }}
                    placeholder="Commitment name"
                    className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                  <div className="relative w-36">
                    <span className="absolute left-3 top-2.5 text-muted-foreground text-xs">{currency}</span>
                    <input
                      type="number"
                      value={exp.amount || ''}
                      onChange={(e) => {
                        const updated = [...fixedExpenseList];
                        updated[index].amount = Number(e.target.value);
                        setFixedExpenseList(updated);
                      }}
                      placeholder="0"
                      className="w-full bg-background border border-border rounded-lg pl-8 pr-3 py-2 text-sm text-right font-medium focus:border-primary outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setFixedExpenseList(fixedExpenseList.filter((_, i) => i !== index))}
                    className="p-2 text-muted-foreground hover:text-destructive rounded-md"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setFixedExpenseList([...fixedExpenseList, { name: 'New Bill / Loan', amount: 150, category: 'General' }])}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Fixed Commitment
              </button>
            </div>

            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 flex justify-between items-center">
              <span className="text-sm text-amber-600 dark:text-amber-400 font-medium">Total Fixed Commitments</span>
              <span className="text-xl font-bold text-amber-600 dark:text-amber-400">
                {currency} {totalFixedExpenses.toLocaleString()}
              </span>
            </div>
          </div>
        )}

        {/* Step 3: Savings Goals */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <div className="flex items-center gap-2.5 text-primary mb-1">
                <PiggyBank className="h-6 w-6 text-violet-500" />
                <h2 className="text-2xl font-bold">Savings & Financial Goals</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Define what you are saving for (e.g. 3-Month Emergency Fund, Vacation, Down Payment).
              </p>
            </div>

            <div className="space-y-3">
              {goalsList.map((g, index) => (
                <div key={index} className="p-4 border border-border rounded-xl bg-muted/20 space-y-3">
                  <div className="flex justify-between items-center">
                    <input
                      type="text"
                      value={g.name}
                      onChange={(e) => {
                        const updated = [...goalsList];
                        updated[index].name = e.target.value;
                        setGoalsList(updated);
                      }}
                      placeholder="Goal Name"
                      className="font-semibold bg-transparent border-b border-border text-sm focus:border-primary outline-none"
                    />
                    {goalsList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setGoalsList(goalsList.filter((_, i) => i !== index))}
                        className="text-xs text-muted-foreground hover:text-destructive"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Target Amount ({currency})</label>
                      <input
                        type="number"
                        value={g.target_amount || ''}
                        onChange={(e) => {
                          const updated = [...goalsList];
                          updated[index].target_amount = Number(e.target.value);
                          setGoalsList(updated);
                        }}
                        className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-sm outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground block mb-1">Already Saved ({currency})</label>
                      <input
                        type="number"
                        value={g.current_saved || ''}
                        onChange={(e) => {
                          const updated = [...goalsList];
                          updated[index].current_saved = Number(e.target.value);
                          setGoalsList(updated);
                        }}
                        className="w-full bg-background border border-border rounded-lg px-3 py-1.5 text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={() => setGoalsList([...goalsList, { name: 'Vacation Fund', target_amount: 2000, current_saved: 300, target_date: '2026-11-30' }])}
                className="flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline pt-1"
              >
                <Plus className="h-3.5 w-3.5" /> Add Another Goal
              </button>
            </div>
          </div>
        )}

        {/* Step 4: First Planned Future Purchase */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div>
              <div className="flex items-center gap-2.5 text-primary mb-1">
                <ShoppingBag className="h-6 w-6 text-pink-500" />
                <h2 className="text-2xl font-bold">Add a Planned Future Purchase</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                What is something you want to buy soon? We will test this with our instant Affordability Checker.
              </p>
            </div>

            <div className="p-5 border border-border rounded-xl bg-card space-y-4 shadow-sm">
              <div>
                <label className="text-xs font-medium text-muted-foreground block mb-1">Item Name</label>
                <input
                  type="text"
                  value={futurePurchase.name}
                  onChange={(e) => setFuturePurchase({ ...futurePurchase, name: e.target.value })}
                  placeholder="e.g. New Laptop, Sony Headphones, Trip Ticket"
                  className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Expected Price ({currency})</label>
                  <input
                    type="number"
                    value={futurePurchase.expected_amount || ''}
                    onChange={(e) => setFuturePurchase({ ...futurePurchase, expected_amount: Number(e.target.value) })}
                    placeholder="1000"
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-semibold focus:border-primary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-muted-foreground block mb-1">Target Date</label>
                  <input
                    type="date"
                    value={futurePurchase.target_date}
                    onChange={(e) => setFuturePurchase({ ...futurePurchase, target_date: e.target.value })}
                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm focus:border-primary outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="text-xs text-muted-foreground flex items-center gap-2 p-3 bg-muted/40 rounded-lg">
              <Zap className="h-4 w-4 text-amber-500 flex-shrink-0" />
              <span>You can test more purchases and adjust target dates at any time inside the app.</span>
            </div>
          </div>
        )}

        {/* Step 5: Instant MoneyPlan Preview & Launch */}
        {step === 5 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="text-center">
              <div className="inline-flex p-3 bg-emerald-500/10 text-emerald-500 rounded-full mb-3">
                <Sparkles className="h-8 w-8 animate-bounce" />
              </div>
              <h2 className="text-2xl font-bold">Your MoneyPlan is Ready!</h2>
              <p className="text-sm text-muted-foreground mt-1">
                Here is your personalized weekly spending capacity based on your data.
              </p>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-4 bg-muted/30 border border-border rounded-xl text-center">
                <span className="text-xs text-muted-foreground block">Monthly Income</span>
                <span className="text-lg font-bold text-foreground mt-0.5 block">
                  {currency} {totalMonthlyIncome.toLocaleString()}
                </span>
              </div>
              <div className="p-4 bg-muted/30 border border-border rounded-xl text-center">
                <span className="text-xs text-muted-foreground block">Fixed Obligations</span>
                <span className="text-lg font-bold text-amber-500 mt-0.5 block">
                  {currency} {totalFixedExpenses.toLocaleString()}
                </span>
              </div>
              <div className="p-4 col-span-2 sm:col-span-1 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-center">
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold block">Weekly Safe Spend</span>
                <span className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-0.5 block">
                  {currency} {safeWeeklySpend.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-primary/20 bg-primary/5 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-primary">
                <ShieldCheck className="h-5 w-5" />
                <span>Next 6-Week Strategy</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                By sticking to a max discretionary spend of <strong>{currency} {safeWeeklySpend}/week</strong>, you will cover all your fixed commitments, fund your goals, and know exactly when you can safely afford <strong>{futurePurchase.name}</strong>.
              </p>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-8 border-t border-border mt-8">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={loading}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground rounded-lg border border-border hover:bg-accent transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
          ) : (
            <div />
          )}

          {step < 5 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 rounded-lg shadow-md transition-all"
            >
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleComplete}
              disabled={loading}
              className="flex items-center gap-2 px-8 py-3 text-base font-bold bg-emerald-600 text-white hover:bg-emerald-500 rounded-xl shadow-lg shadow-emerald-500/25 transition-all transform hover:scale-[1.02]"
            >
              {loading ? 'Generating Your Plan...' : 'Launch My 6-Week Plan 🚀'}
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
