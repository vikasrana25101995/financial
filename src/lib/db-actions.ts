'use server';

import { db, q } from './supabase-server';
import { getAuthenticatedUserId } from './auth-actions';

// Helper to format dates to YYYY-MM-DD
function formatDate(date: any): string {
  if (!date) return '';
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

// Helper to convert DB rows to matching types
function castNumber(val: any): number {
  return val !== null && val !== undefined ? parseFloat(val) : 0;
}

const today = () => new Date().toISOString().split('T')[0];

// Drop undefined keys so a partial update only touches the fields that were sent.
function defined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined)) as Partial<T>;
}

// Fallback user ID if not authenticated (only for development sandbox)
const MOCK_USER_ID = '00000000-0000-0000-0000-000000000000';

async function getUserId(): Promise<string> {
  const userId = await getAuthenticatedUserId();
  if (!userId) {
    if (process.env.NODE_ENV === 'development') {
      return MOCK_USER_ID;
    }
    throw new Error('Unauthorized: Session has expired or is invalid.');
  }
  return userId;
}

// --- Row mappers ---
const mapIncome = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  title: row.title,
  amount: castNumber(row.amount),
  category: row.category,
  date: formatDate(row.date),
  notes: row.notes || '',
  payment_method: row.payment_method,
});

const mapExpense = (row: any, investment_type: string, current_value: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  amount: castNumber(row.amount),
  category: row.category,
  date: formatDate(row.date),
  payment_method: row.payment_method,
  merchant: row.merchant || '',
  notes: row.notes || '',
  receipt_url: row.receipt_url || '',
  tags: row.tags || [],
  is_recurring: row.is_recurring,
  recurring_interval: row.recurring_interval || '',
  investment_type: investment_type || '',
  current_value: current_value !== null && current_value !== undefined ? castNumber(current_value) : undefined,
});

const mapEmi = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  loan_name: row.loan_name,
  bank: row.bank,
  principal_amount: castNumber(row.principal_amount),
  interest_rate: castNumber(row.interest_rate),
  monthly_emi: castNumber(row.monthly_emi),
  remaining_balance: castNumber(row.remaining_balance),
  start_date: formatDate(row.start_date),
  end_date: formatDate(row.end_date),
  due_date: row.due_date,
  auto_reminder: row.auto_reminder,
  status: row.status,
});

const mapSubscription = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  service_name: row.service_name,
  monthly_cost: castNumber(row.monthly_cost),
  billing_cycle: row.billing_cycle,
  renewal_date: formatDate(row.renewal_date),
  auto_renew: row.auto_renew,
  category: row.category,
  payment_method: row.payment_method,
});

const mapBudget = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  category: row.category,
  monthly_limit: castNumber(row.monthly_limit),
  alert_threshold: row.alert_threshold,
});

const mapGoal = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  target_amount: castNumber(row.target_amount),
  current_saved: castNumber(row.current_saved),
  target_date: formatDate(row.target_date),
  notes: row.notes || '',
});

const mapContribution = (row: any) => ({
  id: row.id,
  goal_id: row.goal_id,
  amount: castNumber(row.amount),
  source: row.source,
  date: formatDate(row.date),
});

const mapInvestment = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  type: row.type,
  invested_amount: castNumber(row.invested_amount),
  current_value: castNumber(row.current_value),
  purchase_date: row.purchase_date ? formatDate(row.purchase_date) : '',
});

const mapDebt = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  type: row.type,
  total_amount: castNumber(row.total_amount),
  interest_rate: castNumber(row.interest_rate),
  monthly_payment: castNumber(row.monthly_payment),
  remaining_amount: castNumber(row.remaining_amount),
});

const mapBill = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  category: row.category,
  amount: castNumber(row.amount),
  due_date: formatDate(row.due_date),
  status: row.status,
});

const mapFuturePurchase = (row: any) => ({
  id: row.id,
  user_id: row.user_id,
  name: row.name,
  expected_amount: castNumber(row.expected_amount),
  target_date: formatDate(row.target_date),
  category: row.category || 'General',
  priority: row.priority || 'Medium',
  notes: row.notes || '',
  is_purchased: row.is_purchased ?? false,
  created_at: row.created_at,
});

// Shared CRUD helpers scoped to the signed-in user
async function deleteOwned(table: string, id: string, userId: string) {
  const rows = await q(db.from(table).delete().eq('id', id).eq('user_id', userId).select('id'));
  return (rows?.length ?? 0) > 0;
}

async function updateOwned(table: string, id: string, userId: string, patch: object) {
  const fields = defined(patch);
  const req = Object.keys(fields).length === 0
    ? db.from(table).select('*').eq('id', id).eq('user_id', userId).maybeSingle()
    : db.from(table).update(fields).eq('id', id).eq('user_id', userId).select('*').maybeSingle();
  return q(req) as Promise<any>;
}

// --- Profile ---
export async function getProfile() {
  const userId = await getUserId();

  let row: any = await q(
    db.from('profiles').select('id, full_name, avatar_url, currency, plan, onboarding_completed').eq('id', userId).maybeSingle()
  );
  if (!row) {
    // If profile doesn't exist, create a default one
    row = await q(
      db.from('profiles')
        .insert({ id: userId, full_name: 'User', avatar_url: '', currency: 'INR', plan: 'Basic', onboarding_completed: false })
        .select('*')
        .single()
    );
  }
  return {
    id: row.id,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    currency: row.currency,
    plan: row.plan,
    onboarding_completed: row.onboarding_completed ?? false,
  };
}

export async function updateSubscriptionPlan(plan: string) {
  const userId = await getUserId();
  const row: any = await q(
    db.from('profiles').update({ plan }).eq('id', userId).select('id, full_name, avatar_url, currency, plan').single()
  );
  return {
    id: row.id,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    currency: row.currency,
    plan: row.plan
  };
}

export async function updateProfile(profile: any) {
  const userId = await getUserId();
  const fields = defined({
    full_name: profile.full_name,
    avatar_url: profile.avatar_url,
    currency: profile.currency,
  });

  if (Object.keys(fields).length === 0) return getProfile();

  const row: any = await q(
    db.from('profiles').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', userId).select('*').single()
  );
  return {
    id: row.id,
    full_name: row.full_name,
    avatar_url: row.avatar_url,
    currency: row.currency,
    plan: row.plan,
  };
}

// --- Incomes ---
export async function getIncomes() {
  const userId = await getUserId();
  const rows = await q(
    db.from('income')
      .select('id, user_id, title, amount, category, date, notes, payment_method')
      .eq('user_id', userId)
      .order('date', { ascending: false })
  );
  return (rows ?? []).map(mapIncome);
}

export async function addIncome(income: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('income')
      .insert({
        user_id: userId,
        title: income.title,
        amount: income.amount,
        category: income.category,
        date: income.date || today(),
        notes: income.notes || '',
        payment_method: income.payment_method,
      })
      .select('id, user_id, title, amount, category, date, notes, payment_method')
      .single()
  );
  return mapIncome(row);
}

export async function deleteIncome(id: string) {
  const userId = await getUserId();
  return deleteOwned('income', id, userId);
}

async function checkAndProcessSubscriptionRenewalsInternal(userId: string) {
  if (!userId) return;
  try {
    const todayStr = today();
    const subs = await q(
      db.from('subscriptions')
        .select('id, service_name, monthly_cost, billing_cycle, renewal_date, category, payment_method')
        .eq('user_id', userId)
        .lte('renewal_date', todayStr)
    );

    for (const sub of subs ?? []) {
      const renewalDate = new Date(formatDate(sub.renewal_date));
      const todayDate = new Date(todayStr);
      const occurrences: any[] = [];

      while (renewalDate <= todayDate) {
        occurrences.push({
          user_id: userId,
          name: `Subscription: ${sub.service_name}`,
          amount: castNumber(sub.monthly_cost),
          category: sub.category || 'Utilities',
          date: renewalDate.toISOString().split('T')[0],
          payment_method: sub.payment_method || 'Other',
          notes: `Auto-logged renewal for ${sub.service_name}.`,
          tags: ['subscription', sub.service_name.toLowerCase()],
          is_recurring: false,
        });

        if (sub.billing_cycle === 'Yearly') {
          renewalDate.setFullYear(renewalDate.getFullYear() + 1);
        } else {
          renewalDate.setMonth(renewalDate.getMonth() + 1);
        }
      }

      if (occurrences.length) await q(db.from('expenses').insert(occurrences));
      await q(
        db.from('subscriptions')
          .update({ renewal_date: renewalDate.toISOString().split('T')[0] })
          .eq('id', sub.id)
          .eq('user_id', userId)
      );
    }
  } catch (error) {
    console.error('Error in checkAndProcessSubscriptionRenewalsInternal:', error);
  }
}

// --- Expenses ---
async function upsertInvestmentForExpense(row: any, userId: string, type: string, currentValue: any) {
  await q(
    db.from('investments').upsert(
      {
        id: row.id,
        user_id: userId,
        name: row.name,
        type,
        invested_amount: row.amount,
        current_value: currentValue,
        purchase_date: row.date,
      },
      { onConflict: 'id' }
    )
  );
}

export async function getExpenses() {
  const userId = await getUserId();
  try {
    await checkAndProcessSubscriptionRenewalsInternal(userId);
  } catch (ex) {
    console.error('Auto-renew check failed:', ex);
  }
  // Expenses in the Investment category share their id with a row in investments.
  const [rows, investments] = await Promise.all([
    q(
      db.from('expenses')
        .select('id, user_id, name, amount, category, date, payment_method, merchant, notes, receipt_url, tags, is_recurring, recurring_interval')
        .eq('user_id', userId)
        .order('date', { ascending: false })
    ),
    q(db.from('investments').select('id, type, current_value').eq('user_id', userId)),
  ]);
  const invById = new Map((investments ?? []).map((i: any) => [i.id, i]));
  return (rows ?? []).map(row => {
    const inv: any = invById.get(row.id);
    return mapExpense(row, inv?.type, inv?.current_value);
  });
}

export async function addExpense(expense: any) {
  const userId = await getUserId();
  const { investment_type, current_value, ...expenseFields } = expense;

  const row: any = await q(
    db.from('expenses')
      .insert({
        user_id: userId,
        name: expenseFields.name,
        amount: expenseFields.amount,
        category: expenseFields.category,
        date: expenseFields.date || today(),
        payment_method: expenseFields.payment_method,
        merchant: expenseFields.merchant || '',
        notes: expenseFields.notes || '',
        receipt_url: expenseFields.receipt_url || '',
        tags: expenseFields.tags || [],
        is_recurring: expenseFields.is_recurring || false,
        recurring_interval: expenseFields.recurring_interval || '',
      })
      .select('*')
      .single()
  );

  // Handle investment synchronization
  if (row.category === 'Investment') {
    const currVal = current_value !== undefined && current_value !== null ? current_value : row.amount;
    await upsertInvestmentForExpense(row, userId, investment_type || 'Stock', currVal);
  }

  return mapExpense(row, investment_type, current_value);
}

export async function deleteExpense(id: string) {
  const userId = await getUserId();
  await q(db.from('investments').delete().eq('id', id).eq('user_id', userId));
  return deleteOwned('expenses', id, userId);
}

export async function updateExpense(id: string, expense: any) {
  const userId = await getUserId();

  // Separate investment-specific fields
  const { investment_type, current_value, ...expenseFields } = expense;

  const row = await updateOwned('expenses', id, userId, expenseFields);
  if (!row) {
    throw new Error('Expense not found or unauthorized');
  }

  // Handle investment synchronization
  let finalInvestmentType = investment_type || '';
  let finalCurrentValue = current_value;

  if (row.category === 'Investment') {
    let currVal = current_value;
    if (currVal === undefined || currVal === null) {
      const existingInv: any = await q(
        db.from('investments').select('type, current_value').eq('id', row.id).maybeSingle()
      );
      if (existingInv) {
        currVal = castNumber(existingInv.current_value);
        if (!investment_type) {
          finalInvestmentType = existingInv.type;
        }
      } else {
        currVal = row.amount;
      }
    }
    finalCurrentValue = currVal;

    await upsertInvestmentForExpense(row, userId, investment_type || finalInvestmentType || 'Stock', currVal);
  } else {
    await q(db.from('investments').delete().eq('id', id).eq('user_id', userId));
  }

  return mapExpense(row, investment_type || finalInvestmentType, finalCurrentValue);
}

// --- EMIs ---
export async function getEmis() {
  const userId = await getUserId();
  const rows = await q(
    db.from('emis')
      .select('id, user_id, loan_name, bank, principal_amount, interest_rate, monthly_emi, remaining_balance, start_date, end_date, due_date, auto_reminder, status')
      .eq('user_id', userId)
      .order('loan_name', { ascending: true })
  );
  return (rows ?? []).map(mapEmi);
}

export async function addEmi(emi: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('emis')
      .insert({
        user_id: userId,
        loan_name: emi.loan_name,
        bank: emi.bank,
        principal_amount: emi.principal_amount,
        interest_rate: emi.interest_rate,
        monthly_emi: emi.monthly_emi,
        remaining_balance: emi.remaining_balance,
        start_date: emi.start_date,
        end_date: emi.end_date,
        due_date: emi.due_date,
        auto_reminder: emi.auto_reminder || false,
        status: emi.status || 'Active',
      })
      .select('*')
      .single()
  );
  return mapEmi(row);
}

export async function updateEmi(id: string, emi: any) {
  const userId = await getUserId();
  const row = await updateOwned('emis', id, userId, emi);
  return row ? mapEmi(row) : row;
}

export async function deleteEmi(id: string) {
  const userId = await getUserId();
  return deleteOwned('emis', id, userId);
}

// --- Subscriptions ---
export async function getSubscriptions() {
  const userId = await getUserId();
  const rows = await q(
    db.from('subscriptions')
      .select('id, user_id, service_name, monthly_cost, billing_cycle, renewal_date, auto_renew, category, payment_method')
      .eq('user_id', userId)
      .order('service_name', { ascending: true })
  );
  return (rows ?? []).map(mapSubscription);
}

export async function addSubscription(sub: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('subscriptions')
      .insert({
        user_id: userId,
        service_name: sub.service_name,
        monthly_cost: sub.monthly_cost,
        billing_cycle: sub.billing_cycle || 'Monthly',
        renewal_date: sub.renewal_date,
        auto_renew: sub.auto_renew !== undefined ? sub.auto_renew : true,
        category: sub.category,
        payment_method: sub.payment_method,
      })
      .select('*')
      .single()
  );
  return mapSubscription(row);
}

export async function deleteSubscription(id: string) {
  const userId = await getUserId();
  return deleteOwned('subscriptions', id, userId);
}

export async function updateSubscription(id: string, sub: any) {
  const userId = await getUserId();
  const row = await updateOwned('subscriptions', id, userId, sub);
  if (!row) {
    throw new Error('Subscription not found or unauthorized');
  }
  return mapSubscription(row);
}

// --- Budgets ---
export async function getBudgets() {
  const userId = await getUserId();
  const rows = await q(
    db.from('budgets').select('id, user_id, category, monthly_limit, alert_threshold').eq('user_id', userId)
  );
  return (rows ?? []).map(mapBudget);
}

export async function addBudget(budget: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('budgets')
      .upsert(
        {
          user_id: userId,
          category: budget.category,
          monthly_limit: budget.monthly_limit,
          alert_threshold: budget.alert_threshold !== undefined ? budget.alert_threshold : 80,
        },
        { onConflict: 'user_id,category' }
      )
      .select('*')
      .single()
  );
  return mapBudget(row);
}

export async function updateBudget(id: string, budget: any) {
  const userId = await getUserId();
  const row = await updateOwned('budgets', id, userId, budget);
  return row ? mapBudget(row) : row;
}

// --- Savings Goals ---
export async function getSavingsGoals() {
  const userId = await getUserId();
  const rows = await q(
    db.from('savings_goals')
      .select('id, user_id, name, target_amount, current_saved, target_date, notes')
      .eq('user_id', userId)
      .order('target_date', { ascending: true })
  );
  return (rows ?? []).map(mapGoal);
}

export async function addSavingsGoal(goal: any) {
  const userId = await getUserId();
  const row: any = await q(
    db.from('savings_goals')
      .insert({
        user_id: userId,
        name: goal.name,
        target_amount: goal.target_amount,
        current_saved: goal.current_saved || 0,
        target_date: goal.target_date,
        notes: goal.notes || '',
      })
      .select('*')
      .single()
  );

  // Record initial savings as a contribution if greater than 0
  const initialSaved = castNumber(goal.current_saved);
  if (initialSaved > 0) {
    await q(
      db.from('savings_contributions').insert({
        goal_id: row.id,
        amount: initialSaved,
        source: 'Initial Savings',
        date: goal.target_date || today(),
      })
    );
  }

  return { ...mapGoal(row), current_saved: initialSaved };
}

export async function updateSavingsGoal(id: string, goal: any) {
  const userId = await getUserId();
  const row = await updateOwned('savings_goals', id, userId, goal);
  return row ? mapGoal(row) : row;
}

export async function deleteSavingsGoal(id: string) {
  const userId = await getUserId();
  return deleteOwned('savings_goals', id, userId);
}

// --- Savings Contributions ---
// Contributions have no user_id column; ownership is checked through the parent goal.
async function getOwnedGoal(goalId: string) {
  const userId = await getUserId();
  const goal: any = await q(
    db.from('savings_goals').select('id, current_saved').eq('id', goalId).eq('user_id', userId).maybeSingle()
  );
  if (!goal) throw new Error('Savings goal not found or unauthorized');
  return goal;
}

export async function getSavingsContributions(goalId: string) {
  await getOwnedGoal(goalId);
  const rows = await q(
    db.from('savings_contributions')
      .select('id, goal_id, amount, source, date')
      .eq('goal_id', goalId)
      .order('date', { ascending: false })
      .order('created_at', { ascending: false })
  );
  return (rows ?? []).map(mapContribution);
}

export async function addSavingsContribution(contrib: any) {
  const goal = await getOwnedGoal(contrib.goal_id);
  const row = await q(
    db.from('savings_contributions')
      .insert({
        goal_id: contrib.goal_id,
        amount: contrib.amount,
        source: contrib.source,
        date: contrib.date || today(),
      })
      .select('id, goal_id, amount, source, date')
      .single()
  );

  // ponytail: read-then-write, not atomic; move to an RPC if two tabs add to the same goal at once.
  await q(
    db.from('savings_goals')
      .update({ current_saved: castNumber(goal.current_saved) + castNumber(contrib.amount) })
      .eq('id', contrib.goal_id)
  );

  return mapContribution(row);
}

export async function deleteSavingsContribution(id: string, goalId: string, amount: number) {
  const goal = await getOwnedGoal(goalId);
  const deleted = await q(
    db.from('savings_contributions').delete().eq('id', id).eq('goal_id', goalId).select('id')
  );
  if ((deleted?.length ?? 0) > 0) {
    await q(
      db.from('savings_goals')
        .update({ current_saved: Math.max(0, castNumber(goal.current_saved) - castNumber(amount)) })
        .eq('id', goalId)
    );
    return true;
  }
  return false;
}

// --- Investments ---
export async function getInvestments() {
  const userId = await getUserId();
  const rows = await q(
    db.from('investments')
      .select('id, user_id, name, type, invested_amount, current_value, purchase_date')
      .eq('user_id', userId)
      .order('purchase_date', { ascending: false })
  );
  return (rows ?? []).map(mapInvestment);
}

export async function addInvestment(inv: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('investments')
      .insert({
        user_id: userId,
        name: inv.name,
        type: inv.type,
        invested_amount: inv.invested_amount,
        current_value: inv.current_value,
        purchase_date: inv.purchase_date || null,
      })
      .select('*')
      .single()
  );
  return mapInvestment(row);
}

export async function deleteInvestment(id: string) {
  const userId = await getUserId();
  return deleteOwned('investments', id, userId);
}

// --- Debts ---
export async function getDebts() {
  const userId = await getUserId();
  const rows = await q(
    db.from('debts')
      .select('id, user_id, name, type, total_amount, interest_rate, monthly_payment, remaining_amount')
      .eq('user_id', userId)
      .order('name', { ascending: true })
  );
  return (rows ?? []).map(mapDebt);
}

export async function addDebt(debt: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('debts')
      .insert({
        user_id: userId,
        name: debt.name,
        type: debt.type,
        total_amount: debt.total_amount,
        interest_rate: debt.interest_rate || 0,
        monthly_payment: debt.monthly_payment || 0,
        remaining_amount: debt.remaining_amount,
      })
      .select('*')
      .single()
  );
  return mapDebt(row);
}

export async function updateDebt(id: string, debt: any) {
  const userId = await getUserId();
  const row = await updateOwned('debts', id, userId, debt);
  return row ? mapDebt(row) : row;
}

export async function deleteDebt(id: string) {
  const userId = await getUserId();
  return deleteOwned('debts', id, userId);
}

// --- Bills ---
export async function getBills() {
  const userId = await getUserId();
  const rows = await q(
    db.from('bills')
      .select('id, user_id, name, category, amount, due_date, status')
      .eq('user_id', userId)
      .order('due_date', { ascending: true })
  );
  return (rows ?? []).map(mapBill);
}

export async function addBill(bill: any) {
  const userId = await getUserId();
  const row = await q(
    db.from('bills')
      .insert({
        user_id: userId,
        name: bill.name,
        category: bill.category,
        amount: bill.amount,
        due_date: bill.due_date,
        status: bill.status || 'Unpaid',
      })
      .select('*')
      .single()
  );
  return mapBill(row);
}

export async function updateBill(id: string, bill: any) {
  const userId = await getUserId();
  const row = await updateOwned('bills', id, userId, bill);
  return row ? mapBill(row) : row;
}

export async function deleteBill(id: string) {
  const userId = await getUserId();
  return deleteOwned('bills', id, userId);
}

// --- Savings Allocations (50/30/20 Rule) ---
export async function getAllocations() {
  const userId = await getUserId();
  const row = await q(db.from('allocations').select('*').eq('user_id', userId).maybeSingle());
  if (row) return row;
  return q(
    db.from('allocations')
      .insert({ user_id: userId, essentials_pct: 50, wants_pct: 30, savings_pct: 20 })
      .select('*')
      .single()
  );
}

export async function updateAllocations(pcts: { essentials_pct: number; wants_pct: number; savings_pct: number }) {
  const userId = await getUserId();
  const sum = pcts.essentials_pct + pcts.wants_pct + pcts.savings_pct;
  if (sum !== 100) {
    throw new Error('Allocation percentages must sum to exactly 100%');
  }

  return q(
    db.from('allocations')
      .upsert(
        { user_id: userId, essentials_pct: pcts.essentials_pct, wants_pct: pcts.wants_pct, savings_pct: pcts.savings_pct },
        { onConflict: 'user_id' }
      )
      .select('*')
      .single()
  );
}

// ==========================================
// --- MoneyPlan MVP: Future Purchases ---
// ==========================================

export async function getFuturePurchases() {
  const userId = await getUserId();
  const rows = await q(
    db.from('future_purchases')
      .select('id, user_id, name, expected_amount, target_date, category, priority, notes, is_purchased, created_at')
      .eq('user_id', userId)
      .order('target_date', { ascending: true })
  );
  return (rows ?? []).map(mapFuturePurchase);
}

export async function addFuturePurchase(purchase: {
  name: string;
  expected_amount: number;
  target_date: string;
  category?: string;
  priority?: string;
  notes?: string;
}) {
  const userId = await getUserId();
  const row = await q(
    db.from('future_purchases')
      .insert({
        user_id: userId,
        name: purchase.name,
        expected_amount: purchase.expected_amount,
        target_date: purchase.target_date,
        category: purchase.category || 'General',
        priority: purchase.priority || 'Medium',
        notes: purchase.notes || '',
      })
      .select('*')
      .single()
  );
  return mapFuturePurchase(row);
}

export async function updateFuturePurchase(
  id: string,
  purchase: Partial<{
    name: string;
    expected_amount: number;
    target_date: string;
    category: string;
    priority: string;
    notes: string;
    is_purchased: boolean;
  }>
) {
  const userId = await getUserId();
  const fields = defined({
    name: purchase.name,
    expected_amount: purchase.expected_amount,
    target_date: purchase.target_date,
    category: purchase.category,
    priority: purchase.priority,
    notes: purchase.notes,
    is_purchased: purchase.is_purchased,
  });
  if (Object.keys(fields).length === 0) return null;

  const row = await updateOwned('future_purchases', id, userId, fields);
  return row ? mapFuturePurchase(row) : null;
}

export async function deleteFuturePurchase(id: string) {
  const userId = await getUserId();
  return deleteOwned('future_purchases', id, userId);
}

// ==========================================
// --- MoneyPlan MVP: Financial Plans Cache ---
// ==========================================

export async function saveFinancialPlan(planData: any, aiSummary: string = '') {
  const userId = await getUserId();
  return q(
    db.from('financial_plans')
      .insert({ user_id: userId, plan_data: planData, ai_summary: aiSummary })
      .select('*')
      .single()
  );
}

export async function getLatestFinancialPlan() {
  const userId = await getUserId();
  const row: any = await q(
    db.from('financial_plans')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle()
  );
  if (!row) return null;
  return {
    id: row.id,
    plan_data: typeof row.plan_data === 'string' ? JSON.parse(row.plan_data) : row.plan_data,
    ai_summary: row.ai_summary,
    created_at: row.created_at
  };
}

// ==========================================
// --- MoneyPlan MVP: Feedback System ---
// ==========================================

export async function submitFeedback(feedback: {
  rating: number;
  category?: string;
  message: string;
  would_pay?: boolean;
  feature_request?: string;
}) {
  const userId = await getUserId().catch(() => null);
  return q(
    db.from('feedback')
      .insert({
        user_id: userId,
        rating: feedback.rating,
        category: feedback.category || 'General',
        message: feedback.message,
        would_pay: feedback.would_pay ?? false,
        feature_request: feedback.feature_request || ''
      })
      .select('*')
      .single()
  );
}

export async function getFeedbackList() {
  return (await q(db.from('feedback').select('*').order('created_at', { ascending: false }).limit(50))) ?? [];
}

// ==========================================
// --- MoneyPlan MVP: Onboarding Batch Save ---
// ==========================================

export async function completeOnboardingStatus() {
  const userId = await getUserId();
  await q(db.from('profiles').update({ onboarding_completed: true }).eq('id', userId));
  return { success: true };
}

export async function saveOnboardingData(payload: {
  currency?: string;
  incomes: Array<{ title: string; amount: number; frequency?: string; category?: string }>;
  fixedExpenses: Array<{ name: string; amount: number; due_date?: string; category?: string }>;
  goals: Array<{ name: string; target_amount: number; current_saved: number; target_date?: string }>;
  futurePurchase?: { name: string; expected_amount: number; target_date: string; category?: string };
}) {
  const userId = await getUserId();

  // 1. Update Profile currency and onboarding_completed
  await q(
    db.from('profiles')
      .update(payload.currency ? { currency: payload.currency, onboarding_completed: true } : { onboarding_completed: true })
      .eq('id', userId)
  );

  const todayStr = today();
  const inAYear = new Date();
  inAYear.setFullYear(inAYear.getFullYear() + 1);

  // 2. Insert Incomes
  const incomes = (payload.incomes || []).filter(inc => inc.amount > 0).map(inc => ({
    user_id: userId,
    title: inc.title || 'Primary Salary',
    amount: inc.amount,
    category: inc.category || 'Salary',
    date: todayStr,
    payment_method: 'Direct Deposit',
    notes: inc.frequency || 'Monthly',
  }));
  if (incomes.length) await q(db.from('income').insert(incomes));

  // 3. Insert Recurring Fixed Expenses
  const expenses = (payload.fixedExpenses || []).filter(exp => exp.amount > 0).map(exp => ({
    user_id: userId,
    name: exp.name,
    amount: exp.amount,
    category: exp.category || 'Rent/Housing',
    date: exp.due_date || todayStr,
    payment_method: 'Auto-Debit',
    is_recurring: true,
    recurring_interval: 'Monthly',
  }));
  if (expenses.length) await q(db.from('expenses').insert(expenses));

  // 4. Insert Savings Goals (target_date is NOT NULL in the schema: default to one year out)
  const goals = (payload.goals || []).filter(g => g.target_amount > 0).map(g => ({
    user_id: userId,
    name: g.name || 'Emergency Fund',
    target_amount: g.target_amount,
    current_saved: g.current_saved || 0,
    target_date: g.target_date || inAYear.toISOString().split('T')[0],
  }));
  if (goals.length) await q(db.from('savings_goals').insert(goals));

  // 5. Insert First Planned Future Purchase (if provided)
  if (payload.futurePurchase && payload.futurePurchase.expected_amount > 0) {
    await q(
      db.from('future_purchases').insert({
        user_id: userId,
        name: payload.futurePurchase.name || 'Target Purchase',
        expected_amount: payload.futurePurchase.expected_amount,
        target_date: payload.futurePurchase.target_date || todayStr,
        category: payload.futurePurchase.category || 'General',
        priority: 'High'
      })
    );
  }

  return { success: true };
}

// ==========================================
// --- Complete Financial Context Aggregator ---
// ==========================================

export async function getCompleteFinancialContext() {
  const [profile, incomes, expenses, emis, subscriptions, savingsGoals, futurePurchases] = await Promise.all([
    getProfile(),
    getIncomes(),
    getExpenses(),
    getEmis(),
    getSubscriptions(),
    getSavingsGoals(),
    getFuturePurchases(),
  ]);

  // Extract recurring expenses from expenses table
  const recurringExpenses = expenses
    .filter(e => e.is_recurring)
    .map(e => ({
      id: e.id,
      name: e.name,
      amount: e.amount,
      frequency: e.recurring_interval || 'Monthly',
      due_date: e.date
    }));

  return {
    profile,
    incomes,
    expenses,
    recurringExpenses,
    emis,
    subscriptions,
    savingsGoals,
    futurePurchases
  };
}
