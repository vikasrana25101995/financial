import { SavingsGoal as DbSavingsGoal, SavingsContribution as DbSavingsContribution } from '@/lib/db';

export interface SavingsContribution extends DbSavingsContribution {}

export interface SavingsGoal extends DbSavingsGoal {
  contributions?: SavingsContribution[];
  category?: string;
  parsedNotes?: string;
}

export interface SavingsGoalFormData {
  name: string;
  target_amount: string;
  current_saved: string;
  target_date: string;
  notes?: string;
  category: string;
}
