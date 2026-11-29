import { db, Expense, Income } from '@/lib/db';

export class DailyTrackerService {
  async getExpenses(): Promise<Expense[]> {
    return db.getExpenses();
  }

  async quickLogExpense(expense: Omit<Expense, 'id' | 'user_id'>): Promise<Expense> {
    return db.addExpense(expense);
  }

  async deleteExpense(id: string): Promise<boolean> {
    return db.deleteExpense(id);
  }

  async updateExpense(id: string, expense: Partial<Omit<Expense, 'id' | 'user_id'>>): Promise<Expense> {
    return db.updateExpense(id, expense);
  }

  async logIncome(income: Omit<Income, 'id' | 'user_id'>): Promise<Income> {
    return db.addIncome(income);
  }
}

