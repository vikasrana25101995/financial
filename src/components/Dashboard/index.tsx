'use client';

import React from 'react';
import { Trash2, ArrowDownLeft, ArrowUpRight, ArrowRight } from 'lucide-react';
import QuickAdd, { MODES, type Mode } from '@/components/DailyTracker/QuickAdd';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { parseTransaction, saveParsedTransaction } from '@/components/DailyTracker/CORE/hooks';
import { useExpenses } from '@/components/Expenses/CORE/hooks';
import { useIncome } from '@/components/Income/CORE/hooks';
import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/db';
import { toast } from 'sonner';

// Header add buttons: Speak is the main action; Snap and Type are outlined.
const ADD_STYLE: Record<Mode, string> = {
  voice: 'bg-primary text-primary-foreground hover:bg-primary/90',
  snap: 'bg-card border border-border hover:bg-muted',
  form: 'bg-card border border-border hover:bg-muted',
};
// "Where it went" bar colours, biggest category first
const CAT_BAR = ['bg-primary', 'bg-[#1f9d6b]', 'bg-[var(--money-out)]'];
const CARD = 'rounded-[1.25rem] border border-border bg-card';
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
  const inTotal = sumOf(monthIn);
  const outTotal = sumOf(monthOut);
  const left = inTotal - outTotal;
  const spentPct = inTotal > 0 ? Math.round((outTotal / inTotal) * 100) : null;
  const todayTotal = totalOn(today);

  // Badge: first month of tracking, or money out vs last month
  const lastMonthDate = new Date(new Date().getFullYear(), new Date().getMonth() - 1, 1);
  const lastMonth = `${lastMonthDate.getFullYear()}-${String(lastMonthDate.getMonth() + 1).padStart(2, '0')}`;
  const lastOut = sumOf(entries.filter(e => e.flow === 'out' && e.date.startsWith(lastMonth)));
  const firstMonth = !entries.some(e => e.date < `${month}-01`);
  const badge = firstMonth ? 'First month tracked'
    : lastOut > 0 ? `${Math.abs(Math.round(((outTotal - lastOut) / lastOut) * 100))}% ${outTotal <= lastOut ? 'less' : 'more'} out than ${lastMonthDate.toLocaleDateString('en-IN', { month: 'short' })}`
    : null;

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

  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{greeting()}{firstName ? `, ${firstName}` : ''}</p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-tight">{monthName}, so far</h1>
        </div>
        <div className="flex gap-2">
          {MODES.map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => setAddMode(id)}
              className={`flex h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${ADD_STYLE[id]}`}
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1.95fr_1fr_1fr] [&>*]:min-w-0">
        {/* Balance = all money in − all money out; the bar is this month's share of income spent */}
        <section className="sm:col-span-2 xl:col-span-1 flex flex-col rounded-[1.25rem] bg-primary p-6 sm:p-7 text-primary-foreground">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] opacity-80">Balance</p>
            {badge && <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">{badge}</span>}
          </div>
          <p className={`mt-4 font-display text-5xl sm:text-6xl font-bold tracking-tight tabular-nums truncate ${balance < 0 ? 'text-rose-200' : ''}`}>
            {balance < 0 ? '−' : ''}{format(Math.abs(balance))}
          </p>
          <div className="mt-auto pt-6">
            <div className="flex justify-between gap-3 text-sm tabular-nums opacity-90">
              <span>{spentPct === null ? 'No income logged this month' : `${spentPct}% of income spent`}</span>
              <span>{left < 0 ? `${format(-left)} over` : `${format(left)} left`}</span>
            </div>
            <div className="mt-2.5 h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div className="h-full rounded-full bg-white" style={{ width: `${Math.min(100, spentPct ?? 0)}%` }} />
            </div>
          </div>
        </section>
        <section className={`${CARD} p-6`}>
          <p className="flex items-center gap-2.5 text-[0.9375rem] text-muted-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--money-in)]/10 text-[var(--money-in)]"><ArrowDownLeft className="h-4 w-4" aria-hidden /></span>
            Money in
          </p>
          <p className="mt-4 font-display text-3xl font-bold tracking-tight tabular-nums text-[var(--money-in)] truncate">{format(inTotal)}</p>
          <p className="mt-2 text-sm text-muted-foreground">{entriesLabel(monthIn.length)} this month</p>
        </section>
        <section className={`${CARD} p-6`}>
          <p className="flex items-center gap-2.5 text-[0.9375rem] text-muted-foreground">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--money-out)]/15 text-[var(--money-out)]"><ArrowUpRight className="h-4 w-4" aria-hidden /></span>
            Money out
          </p>
          <p className="mt-4 font-display text-3xl font-bold tracking-tight tabular-nums truncate">{format(outTotal)}</p>
          <p className="mt-2 text-sm text-muted-foreground tabular-nums">
            {entriesLabel(monthOut.length)} · {format(todayTotal)} today
          </p>
        </section>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2.4fr_1fr] items-start">
        <section className={`${CARD} px-6 pt-5 pb-2 min-w-0`}>
          <div className="flex items-center justify-between pb-4 border-b border-border">
            <h2 className="text-lg font-semibold">Recent activity</h2>
            {entries.length > RECENT && (
              <button onClick={() => setShowAll(s => !s)} className="flex items-center gap-1 text-sm font-semibold text-primary hover:opacity-80">
                {showAll ? 'Show less' : <>See all <ArrowRight className="h-3.5 w-3.5" aria-hidden /></>}
              </button>
            )}
          </div>
          {loading ? (
            <div className="flex justify-center py-6">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
            </div>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground py-8 text-center">
              Your money in and out will show up here. Tap Speak, Snap, or Type to add the first entry.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {recent.map(e => (
                <li key={e.flow + e.id} className="group flex items-center gap-4 py-3.5">
                  <span
                    className={`h-11 w-11 shrink-0 rounded-xl flex items-center justify-center font-semibold ${e.flow === 'in' ? 'bg-[var(--money-in)]/10 text-[var(--money-in)]' : 'bg-muted'}`}
                    aria-hidden
                  >
                    {e.name.charAt(0).toUpperCase()}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{e.name}</p>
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
                      className={`font-display font-bold tabular-nums rounded-md px-1.5 py-0.5 hover:bg-muted ${e.flow === 'in' ? 'text-[var(--money-in)]' : ''}`}
                    >
                      {e.flow === 'in' ? '+' : '−'}{format(e.amount)}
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
              ))}
            </ul>
          )}
        </section>

        <aside className="flex flex-col gap-4">
          <section className={`${CARD} p-6`}>
            <div className="flex justify-between gap-2">
              <h2 className="text-lg font-semibold">Last 7 days</h2>
              <span className="font-display text-lg font-bold tabular-nums">{format(weekTotal)}</span>
            </div>
            <div className="mt-5 grid grid-cols-7 gap-2" role="img" aria-label="Spending over the last 7 days">
              {week.map(({ day, total }) => (
                <div key={day} className="flex flex-col items-center gap-2" title={`${dayLabel(day)}: ${format(total)}`}>
                  <div className="flex h-24 w-full items-end">
                    <span
                      className={`w-full rounded-md ${total === 0 ? (day === today ? 'bg-[var(--money-in)]' : 'bg-border') : day === today ? 'bg-[var(--money-in)]' : 'bg-primary'}`}
                      style={{ height: total === 0 ? 4 : `${Math.max(8, (total / weekMax) * 100)}%` }}
                    />
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {day === today ? 'Today' : new Date(day + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}
                  </span>
                </div>
              ))}
            </div>
          </section>
          <section className={`${CARD} p-6`}>
            <h2 className="text-lg font-semibold">Where it went</h2>
            {topCats.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No spending this month yet.</p>
            ) : topCats.map(([cat, amt], i) => {
              const pct = Math.round((amt / outTotal) * 100);
              return (
                <div key={cat} className="mt-4 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="truncate">{cat} <span className="text-muted-foreground">· {pct}%</span></span>
                    <span className="font-display font-bold tabular-nums">{format(amt)}</span>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${CAT_BAR[i]}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </section>
        </aside>
      </div>
    </div>
  );
}
