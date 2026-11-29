'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useSavings } from './CORE/hooks';
import { SAVINGS_TIPS } from './CORE/constants';
import styles from './STYLE/index.module.scss';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Plus, Trash2, Pencil, CalendarDays, PiggyBank, Target, Info, ArrowUpRight } from 'lucide-react';

export default function SavingsComponent() {
  const { savingsGoals, loading, stats, addGoal, updateGoal, deleteGoal, depositToGoal, deleteContribution, currency, format } = useSavings();
  const [open, setOpen] = useState(false);
  const [depositOpen, setDepositOpen] = useState<string | null>(null);
  const [depositAmount, setDepositAmount] = useState('');
  const [depositSource, setDepositSource] = useState('Chase Savings');
  const [depositDate, setDepositDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [editingGoal, setEditingGoal] = useState<any | null>(null);
  const [currentTipIdx, setCurrentTipIdx] = useState(0);

  const [formData, setFormData] = useState({
    name: '',
    target_amount: '',
    current_saved: '',
    target_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 6 months from now
    notes: '',
    category: 'Other'
  });

  // Cycle savings tips
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentTipIdx((prev) => (prev + 1) % SAVINGS_TIPS.length);
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const startEdit = (item: any) => {
    setEditingGoal(item);
    setFormData({
      name: item.name,
      target_amount: item.target_amount.toString(),
      current_saved: item.current_saved.toString(),
      target_date: item.target_date,
      notes: item.parsedNotes || '',
      category: item.category || 'Other'
    });
    setOpen(true);
  };

  const handleOpenChange = (newOpen: boolean) => {
    setOpen(newOpen);
    if (!newOpen) {
      setEditingGoal(null);
      setFormData({
        name: '',
        target_amount: '',
        current_saved: '',
        target_date: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        notes: '',
        category: 'Other'
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: formData.name,
      target_amount: formData.target_amount,
      current_saved: formData.current_saved,
      target_date: formData.target_date,
      notes: formData.notes,
      category: formData.category
    };

    let success = false;
    if (editingGoal) {
      success = await updateGoal(editingGoal.id, payload);
    } else {
      success = await addGoal(payload);
    }

    if (success) {
      handleOpenChange(false);
    }
  };

  // Dynamic Savings Planning Calculations
  const planningMetrics = useMemo(() => {
    const targetAmt = parseFloat(formData.target_amount) || 0;
    const currentSavedAmt = parseFloat(formData.current_saved) || 0;
    
    if (targetAmt <= 0) return null;

    const targetDate = new Date(formData.target_date);
    const today = new Date();
    
    let months = (targetDate.getFullYear() - today.getFullYear()) * 12 + (targetDate.getMonth() - today.getMonth());
    if (months <= 0) {
      const diffMs = targetDate.getTime() - today.getTime();
      const diffDays = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      const weekly = (targetAmt - currentSavedAmt) / (diffDays / 7);
      return {
        unit: 'day',
        count: diffDays,
        amountNeeded: (targetAmt - currentSavedAmt) / diffDays,
        weeklyNeeded: weekly
      };
    }

    const neededTotal = Math.max(0, targetAmt - currentSavedAmt);
    const amountPerMonth = neededTotal / months;

    return {
      unit: 'month',
      count: months,
      amountNeeded: amountPerMonth,
      weeklyNeeded: amountPerMonth / 4.33
    };
  }, [formData.target_amount, formData.current_saved, formData.target_date]);

  const handleDepositSubmit = async (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const success = await depositToGoal(id, parseFloat(depositAmount), depositSource, depositDate);
    if (success) {
      setDepositOpen(null);
      setDepositAmount('');
      setDepositSource('Chase Savings');
      setDepositDate(new Date().toISOString().split('T')[0]);
    }
  };

  return (
    <div className={styles.savings}>
      {/* Page Header */}
      <div className={styles.savings__header}>
        <div>
          <h1 className={styles.savings__title}>Savings Goals</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Establish, outline, and track target funds for dreams, emergency vaults, and vacations.
          </p>
        </div>

        {/* Configure Goal Trigger */}
        <Dialog open={open} onOpenChange={handleOpenChange}>
          <DialogTrigger render={<Button className="flex items-center gap-2" />}>
            <Plus className="h-4 w-4" /> Add Goal
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>{editingGoal ? 'Edit Savings Goal' : 'Define Savings Goal'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className={styles.savings__form}>
              <div className="grid grid-cols-2 gap-4">
                <div className={styles['savings__form-group']}>
                  <Label htmlFor="category">Target Purchase / Category</Label>
                  <select
                    id="category"
                    name="category"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={formData.category}
                    onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  >
                    <option value="Emergency Fund">Emergency Fund</option>
                    <option value="Vacation">Vacation / Travel</option>
                    <option value="Vehicle">Vehicle (Car/Bike)</option>
                    <option value="Electronics">Electronics (Laptop/Phone)</option>
                    <option value="Home">Home / Real Estate</option>
                    <option value="Education">Education</option>
                    <option value="Other">Other / Purchase</option>
                  </select>
                </div>

                <div className={styles['savings__form-group']}>
                  <Label htmlFor="name">Goal / Plan Name</Label>
                  <Input
                    id="name"
                    name="name"
                    placeholder="e.g. Tesla Down Payment, Europe Trip"
                    value={formData.name}
                    onChange={handleInputChange}
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className={styles['savings__form-group']}>
                  <Label htmlFor="target_amount">Target ({currency})</Label>
                  <Input
                    id="target_amount"
                    name="target_amount"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.target_amount}
                    onChange={handleInputChange}
                    required
                  />
                </div>
                <div className={styles['savings__form-group']}>
                  <Label htmlFor="current_saved">Initial Saved ({currency})</Label>
                  <Input
                    id="current_saved"
                    name="current_saved"
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.current_saved}
                    onChange={handleInputChange}
                    disabled={!!editingGoal}
                  />
                </div>
              </div>

              <div className={styles['savings__form-group']}>
                <Label htmlFor="target_date">Target Date</Label>
                <Input
                  id="target_date"
                  name="target_date"
                  type="date"
                  value={formData.target_date}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className={styles['savings__form-group']}>
                <Label htmlFor="notes">Notes (Optional)</Label>
                <textarea
                  id="notes"
                  name="notes"
                  className="flex min-h-[50px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  placeholder="Keep details about this plan..."
                  value={formData.notes}
                  onChange={handleInputChange}
                />
              </div>

              {/* Dynamic Planning Calculator Widget */}
              {planningMetrics && (
                <div className="bg-blue-500/5 border border-blue-500/10 rounded-xl p-3 mt-1.5 space-y-2 text-sm">
                  <h4 className="font-bold text-xs uppercase tracking-wider text-blue-500 flex items-center gap-1.5">
                    <Target className="h-3.5 w-3.5" /> Savings Plan Summary
                  </h4>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground block font-medium">Timeline:</span>
                      <span className="font-semibold text-foreground">
                        {planningMetrics.count} {planningMetrics.unit}s remaining
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block font-medium">Required Savings:</span>
                      <span className="font-bold text-blue-600 dark:text-blue-400">
                        {format(planningMetrics.amountNeeded)} / {planningMetrics.unit}
                      </span>
                    </div>
                  </div>
                  {planningMetrics.amountNeeded > stats.idleCash && (
                    <div className="text-[10px] leading-relaxed font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 border border-amber-500/20 rounded-md p-2 mt-1">
                      ⚠️ Plan Warning: Required savings ({format(planningMetrics.amountNeeded)}/{planningMetrics.unit}) exceeds your current idle bank cash ({format(stats.idleCash)}). Try selecting a later target date to adjust the plan.
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 mt-1">
                <DialogClose render={<Button type="button" variant="outline" />}>
                  Cancel
                </DialogClose>
                <Button type="submit">{editingGoal ? 'Save Changes' : 'Create Goal'}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tip Banner */}
      <div className={styles['savings__tip-banner']}>
        <Info className="h-4 w-4 text-blue-500 flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-xs uppercase tracking-wider text-blue-500 block mb-0.5">Savings Tip:</span>
          <span className="text-sm font-medium text-muted-foreground">{SAVINGS_TIPS[currentTipIdx]}</span>
        </div>
      </div>

      {/* Summary Cards */}
      <div className={styles.savings__stats}>
        <div className={styles['savings__stat-card']}>
          <span className={styles['savings__stat-title']} title="To add or update your cash present in the bank, go to the Income page and log your starting balances as income (e.g. Chase Checking Starting Balance).">
            Total Bank Cash ⓘ
          </span>
          <span className={styles['savings__stat-value']}>{format(stats.totalCash)}</span>
        </div>
        <div className={styles['savings__stat-card']}>
          <span className={styles['savings__stat-title']}>Earmarked Savings</span>
          <span className={styles['savings__stat-value']}>{format(stats.totalSaved)}</span>
        </div>
        <div className={styles['savings__stat-card']}>
          <span className={styles['savings__stat-title']} title="Unallocated cash sitting in your bank accounts, calculated as: Total Bank Cash - Earmarked Savings.">
            Idle Bank Cash ⓘ
          </span>
          <span className={`${styles['savings__stat-value']} ${stats.idleCash < 0 ? 'text-red-500' : 'text-emerald-500'}`}>
            {format(stats.idleCash)}
          </span>
        </div>
        <div className={styles['savings__stat-card']}>
          <span className={styles['savings__stat-title']}>Active Plans</span>
          <span className={styles['savings__stat-value']}>{stats.activeGoalsCount}</span>
        </div>
      </div>

      {/* Goals Grid */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : savingsGoals.length > 0 ? (
        <div className={styles.savings__grid}>
          {savingsGoals.map((goal) => {
            const progress = goal.target_amount > 0 ? Math.min((goal.current_saved / goal.target_amount) * 100, 100) : 0;
            const isCompleted = progress >= 100;

            return (
              <div key={goal.id} className={styles.savings__card}>
                <div className={styles['savings__card-header']}>
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-wider text-blue-500 block mb-0.5">
                      {goal.category || 'Other'}
                    </span>
                    <h3 className={styles['savings__card-title']}>{goal.name}</h3>
                  </div>
                  {isCompleted ? (
                    <span className="inline-flex items-center rounded-full bg-emerald-50 dark:bg-emerald-950/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                      Completed 🎉
                    </span>
                  ) : (
                    <span className="inline-flex items-center rounded-full bg-blue-50 dark:bg-blue-950/30 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-400">
                      {progress.toFixed(0)}% Saved
                    </span>
                  )}
                </div>

                {goal.parsedNotes && (
                  <p className={styles['savings__card-notes']}>{goal.parsedNotes}</p>
                )}

                <div className={styles['savings__progress-wrapper']}>
                  <div className={styles['savings__progress-info']}>
                    <span className="text-muted-foreground font-semibold">{format(goal.current_saved)}</span>
                    <span className="text-foreground font-bold">Goal: {format(goal.target_amount)}</span>
                  </div>
                  <Progress value={progress} className="h-2" />
                </div>

                {/* Plan Pace details */}
                {!isCompleted && (() => {
                  const targetDate = new Date(goal.target_date);
                  const today = new Date();
                  const months = (targetDate.getFullYear() - today.getFullYear()) * 12 + (targetDate.getMonth() - today.getMonth());
                  const needed = Math.max(0, goal.target_amount - goal.current_saved);
                  
                  if (needed <= 0) return null;

                  if (months <= 0) {
                    const diffDays = Math.max(1, Math.ceil((targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)));
                    return (
                      <div className="bg-muted/40 border border-border/40 rounded-lg p-2 text-[11px] text-muted-foreground flex justify-between items-center mt-1">
                        <span>Pace needed:</span>
                        <span className="font-semibold text-foreground">
                          {format(needed / diffDays)} / day ({diffDays}d left)
                        </span>
                      </div>
                    );
                  }

                  return (
                    <div className="bg-muted/40 border border-border/40 rounded-lg p-2 text-[11px] text-muted-foreground flex justify-between items-center mt-1">
                      <span>Pace needed:</span>
                      <span className="font-semibold text-foreground">
                        {format(needed / months)} / month ({months}m left)
                      </span>
                    </div>
                  );
                })()}

                {/* Recent Contributions list */}
                {goal.contributions && goal.contributions.length > 0 && (
                  <div className={styles['savings__contrib-section']}>
                    <h4 className={styles['savings__contrib-title']}>
                      <Target className="h-3 w-3 text-blue-500" /> Recent Deposits
                    </h4>
                    <div className={styles['savings__contrib-list']}>
                      {goal.contributions.map((contrib) => (
                        <div key={contrib.id} className={styles['savings__contrib-item']}>
                          <div className={styles['savings__contrib-info']}>
                            <span className={styles['savings__contrib-source']}>{contrib.source}</span>
                            <span className={styles['savings__contrib-meta']}>{contrib.date}</span>
                          </div>
                          <div className="flex items-center gap-1.5 font-semibold text-xs">
                            <span className={styles['savings__contrib-amount']}>+{format(contrib.amount)}</span>
                            <button
                              onClick={() => deleteContribution(contrib.id, goal.id, contrib.amount)}
                              className="text-muted-foreground hover:text-destructive opacity-40 hover:opacity-100 transition-opacity"
                              title="Delete Deposit Record"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className={styles['savings__card-footer']}>
                  <div className={styles.savings__date}>
                    <CalendarDays className="h-4 w-4" />
                    <span>Target: {goal.target_date}</span>
                  </div>

                  <div className={styles.savings__actions}>
                    {/* Add funds quick action dialog */}
                    <Dialog open={depositOpen === goal.id} onOpenChange={(isOpen) => setDepositOpen(isOpen ? goal.id : null)}>
                      <DialogTrigger render={<Button size="icon" variant="outline" className="h-8 w-8 text-blue-600 hover:text-blue-700" title="Deposit Money" />}>
                        <ArrowUpRight className="h-4 w-4" />
                      </DialogTrigger>
                      <DialogContent className="sm:max-w-[320px]">
                        <DialogHeader>
                          <DialogTitle>Add Funds: {goal.name}</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={(e) => handleDepositSubmit(e, goal.id)} className="flex flex-col gap-3 mt-2">
                          <div className={styles['savings__form-group']}>
                            <Label htmlFor="depositAmount">Deposit Amount ({currency})</Label>
                            <Input
                              id="depositAmount"
                              type="number"
                              step="0.01"
                              placeholder="0.00"
                              value={depositAmount}
                              onChange={(e) => setDepositAmount(e.target.value)}
                              required
                              autoFocus
                            />
                          </div>
                          <div className={styles['savings__form-group']}>
                            <Label htmlFor="depositSource">Source Account</Label>
                            <select
                              id="depositSource"
                              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              value={depositSource}
                              onChange={(e) => setDepositSource(e.target.value)}
                            >
                              <option value="Chase Savings">Chase Savings</option>
                              <option value="Bank Transfer">Bank Transfer</option>
                              <option value="Cash / Vault">Cash / Vault</option>
                              <option value="Vanguard HYSA">Vanguard HYSA</option>
                              <option value="Fidelity Cash">Fidelity Cash</option>
                              <option value="Under Mattress">Under Mattress</option>
                            </select>
                          </div>
                          <div className={styles['savings__form-group']}>
                            <Label htmlFor="depositDate">Deposit Date</Label>
                            <Input
                              id="depositDate"
                              type="date"
                              value={depositDate}
                              onChange={(e) => setDepositDate(e.target.value)}
                              required
                            />
                          </div>
                          <div className="flex justify-end gap-2.5 mt-2">
                            <DialogClose render={<Button type="button" variant="outline" size="sm" />}>
                              Cancel
                            </DialogClose>
                            <Button type="submit" size="sm">Deposit</Button>
                          </div>
                        </form>
                      </DialogContent>
                    </Dialog>

                    <Button size="icon" variant="outline" className="h-8 w-8 text-muted-foreground hover:text-foreground" onClick={() => startEdit(goal)} title="Edit Goal">
                      <Pencil className="h-4 w-4" />
                    </Button>

                    <Button size="icon" variant="outline" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={() => deleteGoal(goal.id)} title="Delete Goal">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-card border border-border rounded-2xl p-16 text-center shadow-sm">
          <PiggyBank className="h-16 w-16 mx-auto stroke-1 text-muted-foreground mb-4 opacity-55" />
          <h3 className="text-xl font-bold text-foreground">Empty Savings Ledgers</h3>
          <p className="text-muted-foreground text-sm mt-1 mb-6 max-w-sm mx-auto">
            Break down long term ambitions into micro target dates. Save up for holidays, tech hardware, or safety reserves.
          </p>
          <Button onClick={() => setOpen(true)} className="flex items-center gap-2 mx-auto">
            <Plus className="h-4 w-4" /> Create Your First Goal
          </Button>
        </div>
      )}
    </div>
  );
}
