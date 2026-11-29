import { db, SavingsGoal, SavingsContribution } from '@/lib/db';

export class SavingsService {
  async getSavingsGoals(): Promise<SavingsGoal[]> {
    return db.getSavingsGoals();
  }

  async addSavingsGoal(goal: Omit<SavingsGoal, 'id' | 'user_id' | 'contributions'>): Promise<SavingsGoal> {
    return db.addSavingsGoal(goal);
  }

  async updateSavingsGoal(id: string, goal: Partial<Omit<SavingsGoal, 'id' | 'user_id' | 'contributions'>>): Promise<SavingsGoal> {
    return db.updateSavingsGoal(id, goal);
  }

  async deleteSavingsGoal(id: string): Promise<boolean> {
    return db.deleteSavingsGoal(id);
  }

  async getContributions(goalId: string): Promise<SavingsContribution[]> {
    return db.getSavingsContributions(goalId);
  }

  async addContribution(contrib: { goal_id: string; amount: number; source: string; date?: string }): Promise<SavingsContribution> {
    return db.addSavingsContribution(contrib);
  }

  async deleteContribution(id: string, goalId: string, amount: number): Promise<boolean> {
    return db.deleteSavingsContribution(id, goalId, amount);
  }
}
