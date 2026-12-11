'use client';

import React, { useState, useEffect } from 'react';
import { useProfile } from './CORE/hooks';
import { SUPPORTED_CURRENCIES, PRICING_TIERS } from './CORE/constants';
import { Check } from 'lucide-react';

const CARD = 'rounded-[1.25rem] border border-border bg-card';
const FIELD = 'h-12 w-full rounded-xl border border-input bg-card px-4 text-[0.9375rem] focus-visible:outline-none focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 disabled:opacity-60';

export default function ProfileComponent() {
  const {
    profile,
    loading,
    saving,
    updatingPlan,
    updateProfile,
    subscribe,
    cancel,
    format
  } = useProfile();
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('monthly');

  const [formData, setFormData] = useState({
    full_name: '',
    currency: 'INR'
  });

  useEffect(() => {
    if (profile) {
      setFormData({
        full_name: profile.full_name || '',
        currency: profile.currency || 'INR'
      });
    }
  }, [profile]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      full_name: formData.full_name,
      currency: formData.currency
    });
  };

  if (loading) {
    return (
      <div className="flex h-[50vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  const currentPlanId = profile?.plan || 'Starter';
  const isStarter = (id: string) => id.toLowerCase() === 'basic' || id.toLowerCase() === 'starter';
  const currentTier =
    PRICING_TIERS.find(
      (t) =>
        t.id.toLowerCase() === currentPlanId.toLowerCase() ||
        (isStarter(t.id) && isStarter(currentPlanId))
    ) || PRICING_TIERS[0];
  const isPaying = currentTier.priceMonthly > 0;

  return (
    <div className="mx-auto w-full max-w-6xl flex flex-col gap-6">
      <header>
        <p className="text-sm text-muted-foreground">Settings</p>
        <h1 className="mt-1 font-display text-4xl font-bold tracking-tight">Profile &amp; plan</h1>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_1fr] [&>*]:min-w-0">
        {/* Profile */}
        <section className={`${CARD} p-7`}>
          <div className="flex items-center gap-4 border-b border-border pb-5">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-primary font-display text-2xl font-bold text-primary-foreground">
              {(formData.full_name || 'U').charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h2 className="truncate text-xl font-semibold">{formData.full_name || 'Your account'}</h2>
              {profile?.id && <p className="font-mono text-xs text-muted-foreground">ID {profile.id.substring(0, 16)}…</p>}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Full name
                <input
                  name="full_name"
                  value={formData.full_name}
                  onChange={handleInputChange}
                  placeholder="Enter your name"
                  required
                  disabled={saving}
                  className={`${FIELD} font-normal`}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-semibold">
                Base currency
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={(e) => handleSelectChange('currency', e.target.value)}
                  disabled={saving}
                  className={`${FIELD} font-normal`}
                >
                  {SUPPORTED_CURRENCIES.map(curr => (
                    <option key={curr.code} value={curr.code}>{curr.label}</option>
                  ))}
                </select>
              </label>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">Currency changes formatting across your ledger, charts and budget limits.</p>
            <div className="mt-6 flex justify-end">
              <button type="submit" disabled={saving} className="h-12 rounded-xl bg-primary px-6 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60">
                {saving ? 'Saving…' : 'Save changes'}
              </button>
            </div>
          </form>
        </section>

        {/* Current plan */}
        <section className="flex flex-col rounded-[1.25rem] bg-primary p-7 text-primary-foreground">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] opacity-80">Your plan</p>
            <span className="rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-primary">Active</span>
          </div>
          <h2 className="mt-4 font-display text-4xl font-bold">{currentTier.name}</h2>
          <p className="mt-1.5 text-white/80">{currentTier.description}</p>
          <ul className="mt-4 flex flex-col gap-2">
            {currentTier.features.slice(0, 4).map((f) => (
              <li key={f} className="flex items-center gap-2.5 text-[0.9375rem]">
                <Check className="h-4 w-4 shrink-0" /> {f}
              </li>
            ))}
          </ul>
          <div className="mt-auto flex items-center justify-between border-t border-white/15 pt-4 text-sm">
            <span className="text-white/75">{isPaying ? 'Billed through Razorpay' : 'Free forever'}</span>
            {isPaying ? (
              <button type="button" onClick={cancel} disabled={updatingPlan} className="font-semibold hover:underline disabled:opacity-60">
                Cancel plan
              </button>
            ) : (
              <a href="#upgrades" className="font-semibold hover:underline">See plans</a>
            )}
          </div>
        </section>
      </div>

      {/* Plans */}
      <section id="upgrades" className={`${CARD} p-7`}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold">Compare plans</h2>
            <p className="mt-1 text-muted-foreground">Bill scans, voice entries, AI insights and deeper reports.</p>
          </div>
          <div className="flex w-fit rounded-full border border-border bg-muted p-1 text-sm" role="group" aria-label="Billing period">
            {(['monthly', 'yearly'] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBilling(b)}
                aria-pressed={billing === b}
                className={`rounded-full px-4 py-2 font-semibold capitalize transition-colors ${billing === b ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {b}{b === 'yearly' && ' · save 33%'}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => {
            const isCurrent = currentTier.id === tier.id;
            const price = billing === 'yearly' ? tier.priceYearly : tier.priceMonthly;
            const isUp = tier.priceMonthly > currentTier.priceMonthly;
            return (
              <div key={tier.id} className={`flex flex-col rounded-2xl border p-6 ${isCurrent ? 'border-2 border-[var(--money-in)]' : 'border-border'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">{tier.name}</h3>
                  {isCurrent && <span className="text-xs font-semibold uppercase tracking-wide text-[var(--money-in)]">Current plan</span>}
                </div>
                <p className="mt-3">
                  <span className="font-display text-3xl font-bold">{format(price)}</span>
                  <span className="text-sm text-muted-foreground"> / {billing === 'yearly' ? 'year' : 'month'}</span>
                </p>
                <p className="mt-3 text-[0.9375rem] text-muted-foreground">{tier.description}</p>
                <details className="group mt-3 text-sm">
                  <summary className="cursor-pointer font-semibold text-[var(--money-in)] marker:content-none">
                    What&apos;s included <span className="inline-block transition-transform group-open:rotate-90">›</span>
                  </summary>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {tier.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--money-in)]" /> {f}
                      </li>
                    ))}
                  </ul>
                </details>
                <div className="mt-auto pt-5">
                  {isCurrent ? (
                    <button disabled className="h-12 w-full rounded-xl bg-[var(--money-in)]/10 font-semibold text-primary">Your plan</button>
                  ) : (
                    <button
                      onClick={() => (tier.priceMonthly === 0 ? cancel() : subscribe(tier.id, billing))}
                      disabled={updatingPlan}
                      className={`h-12 w-full rounded-xl font-semibold transition-colors disabled:opacity-60 ${isUp ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'border border-border hover:bg-muted'}`}
                    >
                      {updatingPlan ? 'Please wait…' : isUp ? 'Upgrade' : 'Downgrade'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
