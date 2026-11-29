import { useState, useEffect, useMemo } from 'react';
import { SavingsService } from './services';
import { SavingsGoal, SavingsGoalFormData } from './types';
import { toast } from 'sonner';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/db';

export function useSavings() {
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalCash, setTotalCash] = useState(0);
  const { user } = useAuth();
  const currency = user?.currency || 'INR';

  const service = new SavingsService();

  const loadGoals = async () => {
    try {
      setLoading(true);
      const [list, incomes, expenses] = await Promise.all([
        service.getSavingsGoals(),
        db.getIncomes(),
        db.getExpenses()
      ]);
      const incomeSum = incomes.reduce((acc, curr) => acc + Number(curr.amount), 0);
      const expenseSum = expenses.reduce((acc, curr) => acc + Number(curr.amount), 0);
      setTotalCash(incomeSum - expenseSum);

      const listWithContributions = await Promise.all(
        list.map(async (goal) => {
          const contributions = await service.getContributions(goal.id);
          return { ...goal, contributions };
        })
      );

      const mappedList = listWithContributions.map(goal => {
        let category = 'Other';
        let parsedNotes = goal.notes || '';
        try {
          if (goal.notes && goal.notes.startsWith('{') && goal.notes.endsWith('}')) {
            const parsed = JSON.parse(goal.notes);
            category = parsed.category || 'Other';
            parsedNotes = parsed.text || '';
          }
        } catch (e) {
          // Fallback if not JSON
        }
        return {
          ...goal,
          category,
          parsedNotes
        };
      });

      setSavingsGoals(mappedList);
    } catch (err) {
      toast.error('Failed to load savings goals');
    } finally {
      setLoading(false);
    }
  };

  const handleAddGoal = async (formData: SavingsGoalFormData) => {
    try {
      const notesJson = JSON.stringify({
        category: formData.category || 'Other',
        text: formData.notes || ''
      });
      await service.addSavingsGoal({
        name: formData.name,
        target_amount: Number(formData.target_amount),
        current_saved: Number(formData.current_saved) || 0,
        target_date: formData.target_date,
        notes: notesJson
      });
      toast.success('Savings goal created successfully');
      loadGoals();
      notifyUpdate();
      return true;
    } catch (err) {
      toast.error('Failed to create savings goal');
      return false;
    }
  };

  const handleUpdateGoal = async (id: string, formData: SavingsGoalFormData) => {
    try {
      const notesJson = JSON.stringify({
        category: formData.category || 'Other',
        text: formData.notes || ''
      });
      await service.updateSavingsGoal(id, {
        name: formData.name,
        target_amount: Number(formData.target_amount),
        current_saved: Number(formData.current_saved),
        target_date: formData.target_date,
        notes: notesJson
      });
      toast.success('Savings goal updated successfully');
      loadGoals();
      notifyUpdate();
      return true;
    } catch (err) {
      toast.error('Failed to update savings goal');
      return false;
    }
  };

  const handleDeleteGoal = async (id: string) => {
    try {
      await service.deleteSavingsGoal(id);
      toast.success('Savings goal deleted');
      loadGoals();
      notifyUpdate();
      return true;
    } catch (err) {
      toast.error('Failed to delete savings goal');
      return false;
    }
  };

  const handleDepositToGoal = async (id: string, amount: number, source: string, date?: string) => {
    if (amount <= 0 || isNaN(amount)) {
      toast.error('Please enter a valid deposit amount');
      return false;
    }
    const goal = savingsGoals.find(g => g.id === id);
    if (!goal) return false;

    try {
      await service.addContribution({
        goal_id: id,
        amount: amount,
        source: source || 'Cash',
        date: date || new Date().toISOString().split('T')[0]
      });
      toast.success(`Deposited ${format(amount)} to ${goal.name}!`);
      loadGoals();
      notifyUpdate();
      return true;
    } catch (err) {
      toast.error('Failed to deposit funds');
      return false;
    }
  };

  const handleDeleteContribution = async (contribId: string, goalId: string, amount: number) => {
    try {
      await service.deleteContribution(contribId, goalId, amount);
      toast.success('Contribution removed');
      loadGoals();
      notifyUpdate();
      return true;
    } catch (err) {
      toast.error('Failed to remove contribution');
      return false;
    }
  };

  const notifyUpdate = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('pf_data_updated'));
    }
  };

  const format = (value: number) => {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: currency
    }).format(value);
  };

  const stats = useMemo(() => {
    const totalTarget = savingsGoals.reduce((acc, curr) => acc + Number(curr.target_amount), 0);
    const totalSaved = savingsGoals.reduce((acc, curr) => acc + Number(curr.current_saved), 0);
    const overallProgress = totalTarget > 0 ? (totalSaved / totalTarget) * 100 : 0;
    const activeGoalsCount = savingsGoals.length;
    const idleCash = totalCash - totalSaved;

    return {
      totalTarget,
      totalSaved,
      overallProgress,
      activeGoalsCount,
      totalCash,
      idleCash
    };
  }, [savingsGoals, totalCash]);

  useEffect(() => {
    loadGoals();
    window.addEventListener('pf_data_updated', loadGoals);
    return () => window.removeEventListener('pf_data_updated', loadGoals);
  }, []);

  return {
    savingsGoals,
    loading,
    stats,
    addGoal: handleAddGoal,
    updateGoal: handleUpdateGoal,
    deleteGoal: handleDeleteGoal,
    depositToGoal: handleDepositToGoal,
    deleteContribution: handleDeleteContribution,
    currency,
    format
  };
}
