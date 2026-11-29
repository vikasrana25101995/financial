import { db } from '@/lib/db';

export class DashboardService {
  async fetchAllData() {
    const [profile, incomes, expenses, emis, subscriptions, investments, savingsGoals] = await Promise.all([
      db.getProfile(),
      db.getIncomes(),
      db.getExpenses(),
      db.getEmis(),
      db.getSubscriptions(),
      db.getInvestments(),
      db.getSavingsGoals()
    ]);

    return {
      profile,
      incomes,
      expenses,
      emis,
      subscriptions,
      investments,
      savingsGoals,
      debts: []
    };
  }
}
