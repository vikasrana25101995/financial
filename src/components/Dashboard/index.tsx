'use client';

import React from 'react';
import {
  Trash2, UtensilsCrossed, ShoppingCart, Fuel, Home, Zap, Droplets, Wifi, ShoppingBag, Clapperboard,
  HeartPulse, Plane, GraduationCap, Gift, TrendingUp, Receipt, ArrowDownLeft, ArrowUpRight, ArrowUp, ArrowDown,
  ArrowRight, type LucideIcon,
} from 'lucide-react';
import QuickAdd, { MODES, type Mode } from '@/components/DailyTracker/QuickAdd';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { parseTransaction, saveParsedTransaction } from '@/components/DailyTracker/CORE/hooks';
import { useExpenses } from '@/components/Expenses/CORE/hooks';
import { useIncome } from '@/components/Income/CORE/hooks';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/db';
import { toast } from 'sonner';

const CATEGORY_STYLE: Record<string, { Icon: LucideIcon; tone: string }> = {
  Food: { Icon: UtensilsCrossed, tone: 'bg-orange-500/15 text-orange-600 dark:text-orange-300' },
  Grocery: { Icon: ShoppingCart, tone: 'bg-lime-500/15 text-lime-700 dark:text-lime-300' },
  Fuel: { Icon: Fuel, tone: 'bg-sky-500/15 text-sky-700 dark:text-sky-300' },
  Rent: { Icon: Home, tone: 'bg-stone-500/15 text-stone-700 dark:text-stone-300' },
  Electricity: { Icon: Zap, tone: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-300' },
  Water: { Icon: Droplets, tone: 'bg-cyan-500/15 text-cyan-700 dark:text-cyan-300' },
  Internet: { Icon: Wifi, tone: 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300' },
  Shopping: { Icon: ShoppingBag, tone: 'bg-pink-500/15 text-pink-700 dark:text-pink-300' },
  Entertainment: { Icon: Clapperboard, tone: 'bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300' },
  Healthcare: { Icon: HeartPulse, tone: 'bg-rose-500/15 text-rose-700 dark:text-rose-300' },
  Travel: { Icon: Plane, tone: 'bg-blue-500/15 text-blue-700 dark:text-blue-300' },
  Education: { Icon: GraduationCap, tone: 'bg-violet-500/15 text-violet-700 dark:text-violet-300' },
  Gifts: { Icon: Gift, tone: 'bg-red-500/15 text-red-700 dark:text-red-300' },
  Investment: { Icon: TrendingUp, tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' },
};
const OTHER = { Icon: Receipt, tone: 'bg-muted text-muted-foreground' };
const MONEY_IN = { Icon: ArrowDownLeft, tone: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' };

// Header add buttons: Speak is the main action; Snap and Type are quieter (tinted in dark mode).
const ADD_STYLE: Record<Mode, string> = {
  voice: 'bg-primary text-primary-foreground hover:bg-primary/90 dark:bg-emerald-950 dark:text-emerald-300 dark:ring-1 dark:ring-emerald-500 dark:hover:bg-emerald-900',
  snap: 'bg-card border border-border hover:bg-muted dark:border-transparent dark:bg-indigo-950/70 dark:text-indigo-300 dark:hover:bg-indigo-950',
  form: 'bg-card border border-border hover:bg-muted dark:border-transparent dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-950/80',
};
const CAT_BAR = ['bg-violet-400', 'bg-amber-400', 'bg-rose-400'];
const RECENT = 5;

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().split('T')[0];
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

const entriesLabel = (n: number) => `${n} ${n === 1 ? 'entry' : 'entries'}`;

// Home: this month at a glance, add by voice / screenshot / form, recent entries, last 7 days, top categories.
export default function DashboardComponent() {
  const { user } = useAuth();
  const { rawExpenses, loading, currency, deleteExpense, format } = useExpenses();
  const { incomes, deleteIncome } = useIncome();
  const [addMode, setAddMode] = React.useState<Mode | null>(null);
  const [showAll, setShowAll] = React.useState(false);
  const [editing, setEditing] = React.useState<{ key: string; value: string } | null>(null);

  // One list of money out (expenses) and money in (incomes), newest day first
  type Entry = { id: string; flow: 'out' | 'in'; name: string; category: string; payment_method: string; date: string; amount: number };
  const entries: Entry[] = [
    ...rawExpenses.map(e => ({ id: e.id, flow: 'out' as const, name: e.name, category: e.category, payment_method: e.payment_method, date: e.date, amount: Number(e.amount) })),
    ...incomes.map(i => ({ id: i.id, flow: 'in' as const, name: i.title, category: i.category, payment_method: i.payment_method, date: i.date, amount: Number(i.amount) })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const today = isoDay(0);
  const yesterday = isoDay(1);
  const month = today.slice(0, 7);
  const totalOn = (day: string) =>
    entries.filter(e => e.date === day && e.flow === 'out').reduce((s, e) => s + e.amount, 0);

  // Balance is all time; money in/out are this month, so their difference is the change vs last month.
  const balance = entries.reduce((s, e) => s + (e.flow === 'in' ? e.amount : -e.amount), 0);
  const thisMonth = (flow: Entry['flow']) => entries.filter(e => e.flow === flow && e.date.startsWith(month));
  const monthIn = thisMonth('in');
  const monthOut = thisMonth('out');
  const sumOf = (list: Entry[]) => list.reduce((s, e) => s + e.amount, 0);
  const monthNet = sumOf(monthIn) - sumOf(monthOut);
  const todayTotal = totalOn(today);

  // Top 3 spending categories this month
  const byCat: Record<string, number> = {};
  for (const e of monthOut) byCat[e.category] = (byCat[e.category] ?? 0) + e.amount;
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);

  const week = Array.from({ length: 7 }, (_, i) => isoDay(6 - i)).map(day => ({ day, total: totalOn(day) }));
  const weekMax = Math.max(...week.map(w => w.total), 1);
  const weekTotal = week.reduce((s, w) => s + w.total, 0);

  const dayLabel = (day: string) =>
    day === today ? 'Today' : day === yesterday ? 'Yesterday'
      : new Date(day + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  const onDelete = (e: Entry) => {
    if (window.confirm(`Delete "${e.name}"?`)) (e.flow === 'in' ? deleteIncome : deleteExpense)(e.id);
  };

  // Inline cost edit on a recent entry; every list reloads on 'pf_data_updated'.
  const saveAmount = async (e: Entry, value: string) => {
    const amount = parseFloat(value);
    setEditing(null);
    if (!amount || amount <= 0 || amount === e.amount) return;
    try {
      await (e.flow === 'in' ? db.updateIncome(e.id, { amount }) : db.updateExpense(e.id, { amount }));
      window.dispatchEvent(new Event('pf_data_updated'));
      toast.success(`Updated ${e.name} to ${format(amount)}`);
    } catch {
      toast.error('Failed to update amount');
    }
  };

  const firstName = user?.fullName?.split(' ')[0];
  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long' });
  const recent = entries.slice(0, showAll ? 25 : RECENT);
  const NetIcon = monthNet < 0 ? ArrowDown : ArrowUp;

  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-5 p-1 sm:p-4">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
          <h1 className="text-2xl font-bold tracking-tight">{monthName} overview</h1>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:w-[420px]">
          {MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setAddMode(id)}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold transition-colors ${ADD_STYLE[id]}`}
            >
              <Icon className="h-4 w-4" aria-hidden /> {label}
            </button>
          ))}
        </div>
      </header>

      <Dialog open={addMode !== null} onOpenChange={open => !open && setAddMode(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{MODES.find(m => m.id === addMode)?.label ?? 'Add'} an entry</DialogTitle>
          </DialogHeader>
          <QuickAdd
            mode={addMode ?? 'voice'}
            currency={currency}
            parseMessage={parseTransaction}
            saveParsedTransaction={(t) => saveParsedTransaction(t, currency)}
            onSaved={() => setAddMode(null)}
          />
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.3fr_1fr_1fr] [&>*]:min-w-0">
        {/* Balance = all money in − all money out */}
        <section className="sm:col-span-2 xl:col-span-1 rounded-2xl p-5 sm:p-6 bg-primary text-primary-foreground dark:bg-emerald-900">
          <p className="text-xs uppercase tracking-wider opacity-80 dark:text-emerald-300 dark:opacity-100">Balance</p>
          <p className={`mt-1 text-4xl sm:text-5xl font-semibold tabular-nums ${balance < 0 ? 'text-rose-200' : ''}`}>
            {balance < 0 ? '−' : ''}{format(Math.abs(balance))}
          </p>
          <p className="mt-2 flex items-center gap-1 text-sm tabular-nums opacity-90 dark:text-emerald-300 dark:opacity-100">
            <NetIcon className="h-4 w-4" aria-hidden /> {format(Math.abs(monthNet))} vs last month
          </p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowDownLeft className="h-4 w-4" aria-hidden /> Money in</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 truncate">{format(sumOf(monthIn))}</p>
          <p className="mt-1 text-xs text-muted-foreground">{entriesLabel(monthIn.length)} this month</p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowUpRight className="h-4 w-4" aria-hidden /> Money out</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums truncate">{format(sumOf(monthOut))}</p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {entriesLabel(monthOut.length)} · {format(todayTotal)} today
          </p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2.3fr_1fr] items-start">
        <section className="rounded-2xl border border-border bg-card px-5 pt-4 pb-2 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-sm font-semibold">Recent activity</h2>
            {entries.length > RECENT && (
              <button onClick={() => setShowAll(s => !s)} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                {showAll ? 'Show less' : <>See all <ArrowRight className="h-3.5 w-3.5" aria-hidden /></>}
              </button>
            )}
          </div>
          {loading ? (
            <div className="flex justify-center py-6">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              Your money in and out will show up here. Tap Speak, Snap, or Type to add the first entry.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map(e => {
                const { Icon, tone } = e.flow === 'in' ? MONEY_IN : CATEGORY_STYLE[e.category] ?? OTHER;
                return (
                  <li key={e.flow + e.id} className="group flex items-center gap-3 py-3">
                    <span className={`h-10 w-10 shrink-0 rounded-full flex items-center justify-center ${tone}`}>
                      <Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{e.name}</p>
                      <p className="text-sm text-muted-foreground truncate">{e.category} · {e.payment_method} · {dayLabel(e.date)}</p>
                    </div>
                    {editing?.key === e.flow + e.id ? (
                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        autoFocus
                        aria-label={`Amount for ${e.name}`}
                        value={editing.value}
                        onChange={ev => setEditing({ key: e.flow + e.id, value: ev.target.value })}
                        onBlur={ev => (ev.currentTarget.dataset.cancel ? setEditing(null) : saveAmount(e, ev.currentTarget.value))}
                        onKeyDown={ev => {
                          if (ev.key === 'Escape') ev.currentTarget.dataset.cancel = '1';
                          if (ev.key === 'Enter' || ev.key === 'Escape') ev.currentTarget.blur();
                        }}
                        className="w-28 rounded-md border border-input bg-background px-2 py-1 text-right font-semibold tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                    ) : (
                      <button
                        onClick={() => setEditing({ key: e.flow + e.id, value: String(e.amount) })}
                        aria-label={`Edit amount for ${e.name}`}
                        title="Edit amount"
                        className={`font-semibold tabular-nums rounded-md px-1.5 py-0.5 hover:bg-muted ${e.flow === 'in' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}
                      >
                        {e.flow === 'in' ? '+' : ''}{format(e.amount)}
                      </button>
                    )}
                    <button
                      onClick={() => onDelete(e)}
                      aria-label={`Delete ${e.name}`}
                      className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-muted sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex justify-between text-sm font-semibold">
              <h2>Last 7 days</h2>
              <span className="text-muted-foreground tabular-nums">{format(weekTotal)}</span>
            </div>
            <div className="mt-4 flex items-end justify-center gap-2 h-20" role="img" aria-label="Spending over the last 7 days">
              {week.map(({ day, total }) => (
                <span
                  key={day}
                  title={`${dayLabel(day)}: ${format(total)}`}
                  className={`w-3.5 rounded-sm ${day === today ? 'bg-primary dark:bg-emerald-300' : 'bg-primary/25 dark:bg-emerald-700'}`}
                  style={{ height: `${Math.max(8, (total / weekMax) * 100)}%` }}
                />
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Top categories</h2>
            {topCats.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No spending this month yet.</p>
            ) : topCats.map(([cat, amt], i) => (
              <div key={cat} className="mt-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{cat}</span>
                  <span className="text-muted-foreground tabular-nums">{format(amt)}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${CAT_BAR[i]}`} style={{ width: `${(amt / topCats[0][1]) * 100}%` }} />
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
