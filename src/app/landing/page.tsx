'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  ShieldCheck,
  CalendarDays,
  ShoppingBag,
  Mic,
  Sparkles,
  Lock,
  Wallet,
  Target,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  ShoppingCart,
  UtensilsCrossed,
} from 'lucide-react';
import { PRICING_TIERS, FAQS } from '@/components/Profile/CORE/constants';

const NAV = [
  { href: '#how', label: 'How it works' },
  { href: '#features', label: 'Features' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
];

const FEATURES = [
  {
    icon: CalendarDays,
    title: '6-week money plan',
    body: 'A weekly safe-to-spend number that keeps every bill and savings goal covered until your next payday.',
  },
  {
    icon: ShieldCheck,
    title: '"Can I afford this?"',
    body: 'Type a price, get a green, yellow or red answer with the reasoning behind it, before you buy.',
  },
  {
    icon: ShoppingBag,
    title: 'Future purchases',
    body: 'Queue the things you want. We tell you the date each one becomes safe to buy.',
  },
  {
    icon: Mic,
    title: 'Add spends in seconds',
    body: 'Say it, snap a receipt or type it. No bank login and no spreadsheet.',
  },
  {
    icon: Target,
    title: 'Savings goals',
    body: 'Set a target and a date. See exactly how much to put aside each week to get there.',
  },
  {
    icon: TrendingUp,
    title: 'EMIs, subscriptions & investments',
    body: 'Every recurring commitment in one place, so nothing surprises you at month end.',
  },
];

const STEPS = [
  { title: 'Tell us your income and bills', body: 'A 3-minute setup. Rough numbers are fine.' },
  { title: 'Get your weekly safe spend', body: 'We work out what you can spend each week without touching bills or savings.' },
  { title: 'Check before you buy', body: 'Ask "can I afford this?" any time and get a straight answer.' },
];

// Sample numbers for the live demo.
const INCOME = 4500;
const BILLS = 2100;
const SAVINGS = 900;
const FREE = INCOME - BILLS - SAVINGS;

function usd(n: number) {
  return `$${n.toLocaleString('en-US')}`;
}

export default function LandingPage() {
  const [price, setPrice] = useState(450);
  const left = FREE - price;
  const verdict = left >= FREE * 0.25 ? 'safe' : left >= 0 ? 'tight' : 'no';
  const tone = {
    safe: { label: 'Safe to buy', ring: 'border-emerald-200 bg-emerald-50', pill: 'bg-emerald-600', text: 'text-emerald-700' },
    tight: { label: 'Affordable, but tight', ring: 'border-amber-200 bg-amber-50', pill: 'bg-amber-500', text: 'text-amber-700' },
    no: { label: 'Not this month', ring: 'border-rose-200 bg-rose-50', pill: 'bg-rose-600', text: 'text-rose-700' },
  }[verdict];

  return (
    <div className="min-h-screen bg-white text-slate-900 antialiased selection:bg-emerald-100">
      {/* Nav */}
      <header className="sticky top-0 z-50 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 whitespace-nowrap text-base font-bold tracking-tight sm:text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600 text-white">
              <Wallet className="h-4 w-4" />
            </span>
            AntiGravity Finance
          </Link>
          <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex">
            {NAV.map((n) => (
              <a key={n.href} href={n.href} className="transition-colors hover:text-slate-900">
                {n.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <Link href="/auth/login" className="hidden text-sm font-medium text-slate-600 hover:text-slate-900 sm:inline">
              Sign in
            </Link>
            <Link
              href="/auth/signup"
              className="whitespace-nowrap rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-slate-700"
            >
              Get started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(16,185,129,0.14),transparent)]" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-14 px-6 pb-20 pt-16 md:grid-cols-[1.1fr_1fr] md:pt-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" /> Budgeting without the spreadsheet
            </span>
            <h1 className="mt-6 text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl">
              Know what you can
              <span className="block text-emerald-600">safely spend.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-600">
              AntiGravity turns your income and bills into one weekly number, and tells you
              before you buy whether something fits.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/auth/signup"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-emerald-600/20 transition hover:bg-emerald-700"
              >
                Start free <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#demo"
                className="inline-flex items-center justify-center rounded-xl border border-slate-300 px-6 py-3.5 font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Try the live demo
              </a>
            </div>
            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500">
              {['Free plan forever', 'No bank login', '3-minute setup'].map((t) => (
                <li key={t} className="flex items-center gap-1.5">
                  <Check className="h-4 w-4 text-emerald-600" /> {t}
                </li>
              ))}
            </ul>
          </div>

          {/* Product preview */}
          <div className="relative">
            <div className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-emerald-100 to-sky-100 blur-2xl" />
            <div className="relative space-y-4 rounded-3xl border border-slate-200 bg-white p-4 shadow-2xl shadow-slate-900/10">
              {/* Mirrors the dashboard home card (src/components/Dashboard/index.tsx) */}
              <div className="flex flex-col gap-5 rounded-2xl bg-emerald-900 p-5 text-emerald-50">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-sm text-emerald-300">Good evening, Alex</p>
                    <p className="mt-3 text-xs uppercase tracking-wider text-emerald-400">Balance</p>
                    <p className="text-4xl font-semibold tabular-nums">$2,418</p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <div className="flex h-16 items-end gap-1.5" aria-hidden>
                      {[40, 65, 25, 80, 50, 30, 55].map((h, i) => (
                        <span key={i} className={`w-3 rounded-sm ${i === 6 ? 'bg-emerald-300' : 'bg-emerald-700'}`} style={{ height: `${h}%` }} />
                      ))}
                    </div>
                    <span className="text-[11px] text-emerald-400">Last 7 days</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 text-sm">
                  {[
                    { label: 'Money in', value: '$4,200', Icon: ArrowDownLeft },
                    { label: 'Money out', value: '$1,782', Icon: ArrowUpRight },
                    { label: 'Today · 3', value: '$64', Icon: CalendarDays },
                  ].map(({ label, value, Icon }) => (
                    <div key={label} className="min-w-0 rounded-xl bg-emerald-800/60 px-3 py-2">
                      <p className="flex items-center gap-1 text-xs text-emerald-300"><Icon className="h-3.5 w-3.5" aria-hidden /> {label}</p>
                      <p className="truncate font-semibold tabular-nums">{value}</p>
                    </div>
                  ))}
                </div>
              </div>

              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {[
                  { name: 'Salary', meta: 'Money in · Bank', amt: '+$4,200', Icon: ArrowDownLeft, tone: 'bg-emerald-100 text-emerald-700', inflow: true },
                  { name: 'Groceries', meta: 'Groceries · Card', amt: '$48', Icon: ShoppingCart, tone: 'bg-amber-100 text-amber-700' },
                  { name: 'Lunch', meta: 'Food · UPI', amt: '$16', Icon: UtensilsCrossed, tone: 'bg-rose-100 text-rose-700' },
                ].map((r) => (
                  <li key={r.name} className="flex items-center gap-3 px-3 py-2.5">
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${r.tone}`}>
                      <r.Icon className="h-4 w-4" aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{r.name}</p>
                      <p className="text-xs text-slate-500">{r.meta}</p>
                    </div>
                    <span className={`text-sm font-semibold tabular-nums ${r.inflow ? 'text-emerald-600' : ''}`}>{r.amt}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-20 border-y border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Three steps to spending without guilt</h2>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <div key={s.title} className="rounded-2xl border border-slate-200 bg-white p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-emerald-600 text-sm font-bold text-white">
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live demo */}
      <section id="demo" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-5xl px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Can I afford this?</h2>
            <p className="mt-3 text-slate-600">Drag the price and watch the answer change.</p>
          </div>

          <div className="mt-10 grid gap-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 md:grid-cols-2">
            <div>
              <label htmlFor="price" className="text-sm font-medium text-slate-600">
                Something you want to buy
              </label>
              <p className="mt-1 text-4xl font-extrabold tracking-tight">{usd(price)}</p>
              <input
                id="price"
                type="range"
                min={50}
                max={2500}
                step={50}
                value={price}
                onChange={(e) => setPrice(Number(e.target.value))}
                className="mt-4 w-full accent-emerald-600"
              />
              <dl className="mt-6 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Monthly income</dt><dd className="font-medium">{usd(INCOME)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Bills & EMIs</dt><dd className="font-medium">−{usd(BILLS)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Savings (20%)</dt><dd className="font-medium">−{usd(SAVINGS)}</dd></div>
                <div className="flex justify-between border-t border-slate-200 pt-2 font-semibold"><dt>Free to spend</dt><dd className="text-emerald-600">{usd(FREE)}</dd></div>
              </dl>
            </div>

            <div className={`flex flex-col justify-between rounded-2xl border p-6 transition-colors ${tone.ring}`} aria-live="polite">
              <div>
                <span className={`inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide text-white ${tone.pill}`}>
                  {tone.label}
                </span>
                <p className={`mt-4 text-2xl font-bold ${tone.text}`}>
                  {left >= 0 ? `${usd(left)} left this month` : `${usd(-left)} over your limit`}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {verdict === 'no'
                    ? 'This would eat into bills or savings. We show you the date it becomes safe instead.'
                    : verdict === 'tight'
                      ? 'You can buy it with bills and savings still covered, but you will have little cushion left.'
                      : 'Bills and savings stay fully funded, with room to spare.'}
                </p>
              </div>
              <Link href="/auth/signup" className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-slate-900 hover:underline">
                Try it with your own numbers <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="scroll-mt-20 bg-emerald-950 py-20 text-white">
        <div className="mx-auto max-w-6xl px-6">
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">Everything you need, nothing you have to maintain</h2>
          <div className="mt-12 grid gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="bg-emerald-950 p-6">
                <f.icon className="h-6 w-6 text-emerald-400" />
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-emerald-100/70">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className="scroll-mt-20 py-20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Simple pricing</h2>
            <p className="mt-3 text-slate-600">Start free. Upgrade when you want the planning tools. Cancel any time.</p>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {PRICING_TIERS.map((t) => (
              <div
                key={t.id}
                className={`relative flex flex-col rounded-3xl border p-8 ${
                  t.isPopular ? 'border-emerald-600 shadow-xl shadow-emerald-600/10 ring-1 ring-emerald-600' : 'border-slate-200'
                }`}
              >
                {t.badge && (
                  <span
                    className={`absolute -top-3 left-8 rounded-full px-3 py-1 text-xs font-semibold ${
                      t.isPopular ? 'bg-emerald-600 text-white' : 'bg-slate-900 text-white'
                    }`}
                  >
                    {t.badge}
                  </span>
                )}
                <h3 className="text-lg font-semibold">{t.name}</h3>
                <p className="mt-1 min-h-10 text-sm text-slate-500">{t.description}</p>
                <p className="mt-6">
                  <span className="text-5xl font-extrabold tracking-tight">₹{t.priceMonthly}</span>
                  <span className="text-slate-500"> / month</span>
                </p>
                <p className="mt-1 h-5 text-sm text-slate-500">
                  {t.priceYearly > 0 && `or ₹${t.priceYearly.toLocaleString('en-IN')} / year (save 33%)`}
                </p>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {t.features.map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600" /> {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href="/auth/signup"
                  className={`mt-8 rounded-xl px-4 py-3 text-center text-sm font-semibold transition ${
                    t.isPopular ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'border border-slate-300 text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {t.priceMonthly === 0 ? 'Start free' : `Get ${t.name}`}
                </Link>
              </div>
            ))}
          </div>
          <p className="mt-8 flex items-center justify-center gap-2 text-sm text-slate-500">
            <Lock className="h-4 w-4" /> Payments are processed securely by Razorpay. Prices in INR.
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20 border-t border-slate-100 bg-slate-50/60 py-20">
        <div className="mx-auto max-w-3xl px-6">
          <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">Questions</h2>
          <div className="mt-10 divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
            {FAQS.map((f) => (
              <details key={f.question} className="group p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                  {f.question}
                  <span className="ml-4 text-slate-400 transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA + footer */}
      <footer className="py-20">
        <div className="mx-auto max-w-4xl px-6">
          <div className="rounded-3xl bg-emerald-900 px-8 py-14 text-center text-white">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Spend with confidence this week</h2>
            <p className="mx-auto mt-3 max-w-lg text-emerald-100">Set up takes three minutes. The free plan stays free.</p>
            <Link
              href="/auth/signup"
              className="mt-8 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3.5 font-semibold text-emerald-900 transition hover:bg-emerald-50"
            >
              Create my plan <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-12 text-center text-xs text-slate-400">© {new Date().getFullYear()} AntiGravity Finance</p>
        </div>
      </footer>
    </div>
  );
}
