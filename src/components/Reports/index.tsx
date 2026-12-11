'use client';

import React, { useState, useEffect } from 'react';
import { useReports } from './CORE/hooks';
import { CATEGORY_COLORS } from './CORE/constants';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell
} from 'recharts';

const CARD = 'rounded-[1.25rem] border border-border bg-card';
const BTN = 'h-11 rounded-xl px-4 text-sm font-semibold transition-colors';

// Score ring: 0–100 drawn as an arc
function ScoreRing({ score, color }: { score: number; color: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative h-[100px] w-[100px] shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--muted)" strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="9" strokeLinecap="round"
          strokeDasharray={`${(score / 100) * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-bold leading-none">{score}</span>
        <span className="mt-1 text-[11px] text-muted-foreground">of 100</span>
      </div>
    </div>
  );
}

export default function ReportsComponent() {
  const [mounted, setMounted] = useState(false);
  const { loading, monthlyTrends, categoryBreakdown, healthScore, currency, exportCSV, exportExcel, exportPDF, format } = useReports();

  useEffect(() => {
    setMounted(true);
  }, []);

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const health =
    healthScore >= 80
      ? { label: 'Strong · keep it up', desc: 'Healthy savings, controlled EMIs and clear budgets.', color: 'var(--money-in)' }
      : healthScore >= 50
        ? { label: 'Fair · room to grow', desc: 'Budget caps on your top categories could save an extra 10%.', color: 'var(--money-out)' }
        : { label: 'Needs attention', desc: 'Aim to keep at least 10% of income and lower loan EMIs.', color: 'var(--destructive)' };

  const now = new Date();
  const thisMonth = monthlyTrends[monthlyTrends.length - 1] ?? { income: 0, expense: 0 };
  const kept = thisMonth.income - thisMonth.expense;
  const savingsRate = thisMonth.income > 0 ? (kept / thisMonth.income) * 100 : null;
  const monthsWithData = monthlyTrends.filter(m => m.income || m.expense).length;
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1).toLocaleDateString('en-IN', { month: 'long' });

  const spent = categoryBreakdown.reduce((s, c) => s + c.value, 0);
  const pctOf = (v: number) => (spent ? Math.round((v / spent) * 100) : 0);
  const biggest = categoryBreakdown[0];
  const compact = new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
    style: 'currency', currency, notation: 'compact', maximumFractionDigits: 1,
  });

  const barMax = Math.max(thisMonth.income, thisMonth.expense, 1);
  const flowRows = [
    { label: 'Money in', value: thisMonth.income, color: 'bg-[#1a7f55]' },
    { label: 'Money out', value: thisMonth.expense, color: 'bg-primary' },
    { label: 'Kept', value: Math.max(0, kept), color: 'bg-[#1f9d6b]' },
  ];

  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{now.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
          <h1 className="mt-1 font-display text-4xl font-bold tracking-tight">Reports &amp; insights</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={exportCSV} className={`${BTN} border border-border bg-card hover:bg-muted`}>Export CSV</button>
          <button onClick={exportExcel} className={`${BTN} border border-border bg-card hover:bg-muted`}>Export Excel</button>
          <button onClick={exportPDF} className={`${BTN} bg-primary text-primary-foreground hover:bg-primary/90`}>Print / PDF</button>
        </div>
      </header>

      <div className="grid gap-4 md:grid-cols-3 [&>*]:min-w-0">
        <section className={`${CARD} flex items-center gap-5 p-6`}>
          <ScoreRing score={healthScore} color={health.color} />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Financial health</p>
            <p className="mt-0.5 font-semibold" style={{ color: health.color }}>{health.label}</p>
            <p className="mt-1 text-sm text-muted-foreground">{health.desc}</p>
          </div>
        </section>
        <section className={`${CARD} p-6`}>
          <p className="text-sm text-muted-foreground">Savings rate</p>
          <p className={`mt-2 font-display text-5xl font-bold tracking-tight tabular-nums ${savingsRate !== null && savingsRate < 0 ? 'text-destructive' : 'text-[var(--money-in)]'}`}>
            {savingsRate === null ? '—' : `${savingsRate.toFixed(1)}%`}
          </p>
          <p className="mt-2 text-sm text-muted-foreground tabular-nums truncate">
            {savingsRate === null ? 'No income logged this month' : `${format(kept)} kept from ${format(thisMonth.income)}`}
          </p>
        </section>
        <section className={`${CARD} p-6`}>
          <p className="text-sm text-muted-foreground">Biggest expense</p>
          <p className="mt-2 font-display text-5xl font-bold tracking-tight truncate">{biggest?.name ?? '—'}</p>
          <p className="mt-2 text-sm text-muted-foreground tabular-nums truncate">
            {biggest ? `${format(biggest.value)} · ${pctOf(biggest.value)}% of money out` : 'No spending this month yet'}
          </p>
        </section>
      </div>

      <section className={`${CARD} p-6`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-lg font-semibold">Income vs expenses</h2>
          {monthsWithData < 2 && (
            <p className="text-sm text-muted-foreground">Month-on-month trends appear once {nextMonth} is logged</p>
          )}
        </div>
        {monthsWithData < 2 ? (
          <div className="mt-5 flex flex-col gap-4">
            {flowRows.map(r => (
              <div key={r.label} className="grid grid-cols-[5.5rem_1fr_auto] sm:grid-cols-[7.5rem_1fr_9rem] items-center gap-4">
                <span className="text-[0.9375rem]">{r.label}</span>
                <div className="h-7 rounded-lg bg-muted overflow-hidden">
                  <div className={`h-full rounded-lg ${r.color}`} style={{ width: `${(r.value / barMax) * 100}%` }} />
                </div>
                <span className="text-right font-display font-bold tabular-nums">{format(r.value)}</span>
              </div>
            ))}
          </div>
        ) : mounted ? (
          <div className="mt-4 h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyTrends} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false}
                  tickFormatter={(v) => compact.format(Number(v))} />
                <Tooltip formatter={(value) => format(Number(value))} cursor={{ fill: 'var(--muted)' }} />
                <Bar dataKey="income" name="Money in" fill="#1a7f55" radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Money out" fill="#0b3d2e" radius={[6, 6, 0, 0]} />
                <Bar dataKey="savings" name="Kept" fill="#a7dcbc" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="mt-4 h-[280px] rounded-xl bg-muted/50" />
        )}
      </section>

      <section className={`${CARD} p-6`}>
        <h2 className="text-lg font-semibold">Where {format(spent)} went</h2>
        {categoryBreakdown.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No spending this month yet.</p>
        ) : (
          <div className="mt-4 flex flex-col items-center gap-6 lg:flex-row lg:gap-10">
            <div className="relative h-[220px] w-[220px] shrink-0">
              {mounted && (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryBreakdown} innerRadius={72} outerRadius={100} dataKey="value" stroke="none" startAngle={90} endAngle={-270}>
                      {categoryBreakdown.map((_, i) => (
                        <Cell key={i} fill={CATEGORY_COLORS[i % CATEGORY_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => format(Number(value))} />
                  </PieChart>
                </ResponsiveContainer>
              )}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-xs text-muted-foreground">Money out</span>
                <span className="font-display text-xl font-bold">{compact.format(spent)}</span>
              </div>
            </div>
            <ul className="grid w-full flex-1 gap-x-8 sm:grid-cols-2">
              {categoryBreakdown.map((c, i) => (
                <li key={c.name} className="flex items-center gap-3 border-b border-border py-3 text-[0.9375rem]">
                  <span className="h-3 w-3 shrink-0 rounded-[3px]" style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }} />
                  <span className="min-w-0 flex-1 truncate">{c.name} <span className="text-muted-foreground">{pctOf(c.value)}%</span></span>
                  <span className="font-display font-bold tabular-nums">{format(c.value)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}
