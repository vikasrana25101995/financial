'use client';

import React from 'react';
import {
  Trash2, UtensilsCrossed, ShoppingCart, Fuel, Home, Zap, Droplets, Wifi, ShoppingBag, Clapperboard,
  HeartPulse, Plane, GraduationCap, Gift, TrendingUp, Receipt, ArrowDownLeft, ArrowUpRight, type LucideIcon,
} from 'lucide-react';
import QuickAdd from '@/components/DailyTracker/QuickAdd';
import { parseTransaction, saveParsedTransaction } from '@/components/DailyTracker/CORE/hooks';
import { useExpenses } from '@/components/Expenses/CORE/hooks';
import { useIncome } from '@/components/Income/CORE/hooks';
import { useAuth } from '@/lib/auth-context';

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

const isoDay = (offset: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offset);
  return d.toISOString().split('T')[0];
};

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};

// Home: today's spend at a glance, add by voice / screenshot / form, then recent expenses by day.
export default function DashboardComponent() {
  const { user } = useAuth();
  const { rawExpenses, loading, currency, deleteExpense, format } = useExpenses();
  const { incomes, deleteIncome } = useIncome();

  // One list of money out (expenses) and money in (incomes), newest day first
  type Entry = { id: string; flow: 'out' | 'in'; name: string; category: string; payment_method: string; date: string; amount: number };
  const entries: Entry[] = [
    ...rawExpenses.map(e => ({ id: e.id, flow: 'out' as const, name: e.name, category: e.category, payment_method: e.payment_method, date: e.date, amount: Number(e.amount) })),
    ...incomes.map(i => ({ id: i.id, flow: 'in' as const, name: i.title, category: i.category, payment_method: i.payment_method, date: i.date, amount: Number(i.amount) })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const today = isoDay(0);
  const yesterday = isoDay(1);
  const totalOn = (day: string, flow: Entry['flow'] = 'out') =>
    entries.filter(e => e.date === day && e.flow === flow).reduce((s, e) => s + e.amount, 0);

  const todayTotal = totalOn(today);
  const todayCount = entries.filter(e => e.date === today && e.flow === 'out').length;
  const sum = (flow: Entry['flow']) => entries.filter(e => e.flow === flow).reduce((s, e) => s + e.amount, 0);
  const totalIn = sum('in');
  const totalOut = sum('out');
  const balance = totalIn - totalOut;
  const month = today.slice(0, 7);
  const monthNet = entries.filter(e => e.date.startsWith(month)).reduce((s, e) => s + (e.flow === 'in' ? e.amount : -e.amount), 0);
  const count = (flow: Entry['flow']) => entries.filter(e => e.flow === flow).length;
  // Top 3 spending categories this month
  const byCat: Record<string, number> = {};
  for (const e of entries) if (e.flow === 'out' && e.date.startsWith(month)) byCat[e.category] = (byCat[e.category] ?? 0) + e.amount;
  const topCats = Object.entries(byCat).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const week = Array.from({ length: 7 }, (_, i) => isoDay(6 - i)).map(day => ({ day, total: totalOn(day) }));
  const weekMax = Math.max(...week.map(w => w.total), 1);
  const weekTotal = week.reduce((s, w) => s + w.total, 0);

  // Latest 20 entries grouped by day (list is already newest first)
  const groups: { day: string; items: Entry[] }[] = [];
  for (const e of entries.slice(0, 25)) {
    const last = groups[groups.length - 1];
    if (last?.day === e.date) last.items.push(e);
    else groups.push({ day: e.date, items: [e] });
  }
  const dayLabel = (day: string) =>
    day === today ? 'Today' : day === yesterday ? 'Yesterday'
      : new Date(day + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

  const onDelete = (e: Entry) => {
    if (window.confirm(`Delete "${e.name}"?`)) (e.flow === 'in' ? deleteIncome : deleteExpense)(e.id);
  };

  const firstName = user?.fullName?.split(' ')[0];

  const monthName = new Date().toLocaleDateString('en-IN', { month: 'long' });
  const signed = (n: number) => `${n < 0 ? '−' : '+'}${format(Math.abs(n))}`;

  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-5 p-1 sm:p-4">
      <header>
        <p className="text-sm text-muted-foreground">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
        <h1 className="text-2xl font-bold tracking-tight">{monthName} overview</h1>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr]">
        {/* Balance = all money in − all money out */}
        <section className="rounded-2xl p-5 sm:p-6 bg-primary text-primary-foreground dark:bg-gradient-to-br dark:from-violet-700 dark:to-violet-950">
          <p className="text-xs uppercase tracking-wider opacity-80">Balance</p>
          <p className={`mt-1 text-4xl sm:text-5xl font-semibold tabular-nums ${balance < 0 ? 'text-rose-200' : ''}`}>
            {balance < 0 ? '−' : ''}{format(Math.abs(balance))}
          </p>
          <p className="mt-2 text-sm opacity-85 tabular-nums">{signed(monthNet)} this month</p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowDownLeft className="h-4 w-4" aria-hidden /> Money in</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums text-emerald-600 dark:text-emerald-400 truncate">{format(totalIn)}</p>
          <p className="mt-1 text-xs text-muted-foreground">{count('in')} {count('in') === 1 ? 'entry' : 'entries'}</p>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <p className="flex items-center gap-1 text-sm text-muted-foreground"><ArrowUpRight className="h-4 w-4" aria-hidden /> Money out</p>
          <p className="mt-2 text-3xl font-semibold tabular-nums truncate">{format(totalOut)}</p>
          <p className="mt-1 text-xs text-muted-foreground tabular-nums">
            {count('out')} {count('out') === 1 ? 'entry' : 'entries'}{todayCount ? ` · ${format(todayTotal)} today` : ''}
          </p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2.3fr_1fr] items-start">
        <div className="flex flex-col gap-4 min-w-0">
      <QuickAdd
        currency={currency}
        parseMessage={parseTransaction}
        saveParsedTransaction={(t) => saveParsedTransaction(t, currency)}
      />

      {/* Recent expenses grouped by day */}
      <section className="flex flex-col gap-4">
        {loading ? (
          <div className="flex justify-center py-6">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
          </div>
        ) : groups.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">
            Your money in and out will show up here. Tap Speak, Snap, or Type to add the first entry.
          </p>
        ) : (
          groups.map(({ day, items }) => (
            <div key={day}>
              <div className="flex items-baseline justify-between px-1 mb-1.5">
                <h2 className="text-sm font-semibold">{dayLabel(day)}</h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {totalOn(day) > 0 && `${format(totalOn(day))} out`}
                  {totalOn(day) > 0 && totalOn(day, 'in') > 0 && ' · '}
                  {totalOn(day, 'in') > 0 && <span className="text-emerald-600 dark:text-emerald-400">{format(totalOn(day, 'in'))} in</span>}
                </span>
              </div>
              <ul className="bg-card border border-border rounded-xl divide-y divide-border">
                {items.map(e => {
                  const { Icon, tone } = e.flow === 'in' ? MONEY_IN : CATEGORY_STYLE[e.category] ?? OTHER;
                  return (
                    <li key={e.flow + e.id} className="flex items-center gap-3 px-3 py-2.5">
                      <span className={`h-9 w-9 shrink-0 rounded-full flex items-center justify-center ${tone}`}>
                        <Icon className="h-4 w-4" aria-hidden />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{e.name}</p>
                        <p className="text-xs text-muted-foreground">{e.category} · {e.payment_method}</p>
                      </div>
                      <span className={`text-sm font-semibold tabular-nums ${e.flow === 'in' ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                        {e.flow === 'in' ? '+' : ''}{format(e.amount)}
                      </span>
                      <button
                        onClick={() => onDelete(e)}
                        aria-label={`Delete ${e.name}`}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-muted"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </section>
        </div>

        <aside className="flex flex-col gap-4">
          <section className="rounded-2xl border border-border bg-card p-5">
            <div className="flex justify-between text-sm font-semibold">
              <h2>Last 7 days</h2>
              <span className="text-muted-foreground tabular-nums font-normal">{format(weekTotal)}</span>
            </div>
            <div className="mt-4 flex items-end justify-center gap-2 h-20" role="img" aria-label="Spending over the last 7 days">
              {week.map(({ day, total }) => (
                <span
                  key={day}
                  title={`${dayLabel(day)}: ${format(total)}`}
                  className={`w-3.5 rounded-sm ${day === today ? 'bg-primary dark:bg-violet-300' : 'bg-primary/25 dark:bg-violet-400/25'}`}
                  style={{ height: `${Math.max(8, (total / weekMax) * 100)}%` }}
                />
              ))}
            </div>
          </section>
          <section className="rounded-2xl border border-border bg-card p-5">
            <h2 className="text-sm font-semibold">Top categories this month</h2>
            {topCats.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No spending this month yet.</p>
            ) : topCats.map(([cat, amt], i) => (
              <div key={cat} className="mt-3 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="truncate">{cat}</span>
                  <span className="text-muted-foreground tabular-nums">{format(amt)}</span>
                </div>
                <div className="mt-1.5 h-2 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full rounded-full ${['bg-violet-400', 'bg-amber-400', 'bg-rose-400'][i]}`} style={{ width: `${(amt / topCats[0][1]) * 100}%` }} />
                </div>
              </div>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
