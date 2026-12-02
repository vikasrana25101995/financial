'use client';

import React, { useState, useEffect } from 'react';
import { useProfile } from './CORE/hooks';
import { SUPPORTED_CURRENCIES, PRICING_TIERS, FAQS } from './CORE/constants';
import styles from './STYLE/index.module.scss';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  User,
  Crown,
  Sparkles,
  Check,
  ShieldCheck,
  Zap,
  Globe
} from 'lucide-react';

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
    <div className={styles.profile}>
      {/* Page Header */}
      <div className={styles.profile__header}>
        <div className={styles['profile__header-top']}>
          <h1 className={styles.profile__title}>Account & Subscription Settings</h1>
          <p className={styles.profile__subtitle}>
            Manage your personal credentials, currency preferences, and membership upgrade tiers.
          </p>
          <div className={styles.profile__badges}>
            <span className={`${styles.profile__badge} ${styles['profile__badge--plan']}`}>
              <Crown className="h-3.5 w-3.5" />
              Active Plan: {currentTier.name}
            </span>
            <span className={styles.profile__badge}>
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              Currency: {profile?.currency || 'INR'}
            </span>
          </div>
        </div>
      </div>

      {/* Top Grid: Profile Settings + Active Membership Card */}
      <div className={styles['profile__top-grid']}>
        {/* Profile Card */}
        <div className={styles.profile__card}>
          <div className={styles['profile__card-title']}>
            <User className="h-5 w-5 text-amber-500" />
            <span>Personal Information & Preferences</span>
          </div>

          <div className={styles['profile__user-banner']}>
            <div className={styles.profile__avatar}>
              <User className="h-7 w-7" />
            </div>
            <div className={styles['profile__user-info']}>
              <h3 className={styles['profile__user-name']}>
                {formData.full_name || 'Personal Account'}
              </h3>
              <p className={styles['profile__user-id']}>
                ID: {profile?.id ? `${profile.id.substring(0, 16)}...` : 'User ID'}
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className={styles.profile__form}>
            <div className={styles['profile__form-group']}>
              <Label htmlFor="full_name">Full Name</Label>
              <Input
                id="full_name"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                placeholder="Enter your name"
                required
                disabled={saving}
              />
            </div>

            <div className={styles['profile__form-group']}>
              <Label htmlFor="currency">Base Currency / Locale</Label>
              <select
                id="currency"
                name="currency"
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                value={formData.currency}
                onChange={(e) => handleSelectChange('currency', e.target.value)}
                disabled={saving}
              >
                {SUPPORTED_CURRENCIES.map(curr => (
                  <option key={curr.code} value={curr.code}>{curr.label}</option>
                ))}
              </select>
              <p className={styles['profile__form-help']}>
                Base currency changes the formatting across ledgers, charts, and budget limits.
              </p>
            </div>

            <Button type="submit" className="w-full mt-2" disabled={saving}>
              {saving ? 'Saving Changes...' : 'Save Profile Settings'}
            </Button>
          </form>
        </div>

        {/* Current Plan Overview Card */}
        <div className={styles['profile__status-card']}>
          <div className="flex flex-col gap-3">
            <div className={styles['profile__status-header']}>
              <div className="flex flex-col">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">Current Membership</span>
                <h2 className={styles['profile__status-tier']}>{currentTier.name}</h2>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-500">
                <Crown className="h-5 w-5" />
              </div>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {currentTier.description}
            </p>
          </div>

          <div className={styles['profile__status-features']}>
            <span className="text-xs font-semibold text-foreground">Included in your active tier:</span>
            {currentTier.features.slice(0, 4).map((f, i) => (
              <div key={i} className={styles['profile__status-item']}>
                <Check className="h-4 w-4 text-emerald-500 flex-shrink-0" />
                <span>{f}</span>
              </div>
            ))}
          </div>

          <div className="pt-3 border-t border-amber-500/10 flex items-center justify-between text-xs text-muted-foreground">
            <span>Status: <strong className="text-emerald-500">Active</strong></span>
            {isPaying ? (
              <button
                type="button"
                onClick={cancel}
                disabled={updatingPlan}
                className="text-muted-foreground font-semibold hover:underline"
              >
                Cancel subscription
              </button>
            ) : (
              <a href="#upgrades" className="text-amber-500 font-semibold hover:underline flex items-center gap-1">
                Change Plan <Zap className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>

      {/* UPGRADATION SECTION */}
      <div id="upgrades" className={styles.profile__upgrades}>
        <div className={styles['profile__upgrades-header']}>
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs uppercase tracking-wider">
            <Sparkles className="h-4 w-4" />
            <span>Membership Upgrades</span>
          </div>
          <h2 className={styles['profile__upgrades-title']}>Upgrade Your Financial Workspace</h2>
          <p className={styles['profile__upgrades-subtitle']}>
            Scale your personal wealth-building with automated investment sync, multi-currency ledger analytics, and advanced budget calculators.
          </p>
        </div>

        {/* Billing period */}
        <div className="mx-auto mb-6 flex w-fit rounded-full border border-border bg-muted p-1 text-sm" role="group" aria-label="Billing period">
          {(['monthly', 'yearly'] as const).map((b) => (
            <button
              key={b}
              onClick={() => setBilling(b)}
              aria-pressed={billing === b}
              className={`rounded-full px-4 py-1.5 font-medium capitalize transition-colors ${billing === b ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              {b}{b === 'yearly' && ' · save 33%'}
            </button>
          ))}
        </div>

        {/* Pricing Tiers Grid */}
        <div className={styles['profile__plans-grid']}>
          {PRICING_TIERS.map((tier) => {
            const isCurrent = currentTier.id === tier.id;
            const price = billing === 'yearly' ? tier.priceYearly : tier.priceMonthly;

            return (
              <div
                key={tier.id}
                className={`${styles['profile__plan-card']} ${tier.isPopular ? styles['profile__plan-card--popular'] : ''} ${isCurrent ? styles['profile__plan-card--active-plan'] : ''}`}
              >
                {tier.badge && (
                  <span className={styles['profile__plan-badge']}>{tier.badge}</span>
                )}

                <div className={styles['profile__plan-header']}>
                  <h3 className={styles['profile__plan-name']}>{tier.name}</h3>
                  <p className={styles['profile__plan-description']}>{tier.description}</p>
                </div>

                <div className={styles['profile__price-container']}>
                  <span className={styles.profile__price}>{format(price)}</span>
                  <span className={styles.profile__period}>/ {billing === 'yearly' ? 'year' : 'month'}</span>
                </div>

                {/* Features List */}
                <div className={styles['profile__features-list']}>
                  {tier.features.map((feature, idx) => (
                    <div key={idx} className={styles['profile__feature-item']}>
                      <Check className="h-4 w-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </div>
                  ))}
                </div>

                {/* Upgrade / Current Action Button */}
                {isCurrent ? (
                  <Button disabled variant="outline" className={styles['profile__plan-btn']}>
                    ✓ Current Active Plan
                  </Button>
                ) : (
                  <Button
                    onClick={() => (tier.priceMonthly === 0 ? cancel() : subscribe(tier.id, billing))}
                    disabled={updatingPlan}
                    className={`${styles['profile__plan-btn']} ${tier.isPopular ? styles['profile__plan-btn--upgrade'] : ''}`}
                    variant={tier.isPopular ? 'default' : 'outline'}
                  >
                    {updatingPlan
                      ? 'Please wait...'
                      : tier.priceMonthly === 0
                        ? 'Downgrade to Free'
                        : isPaying
                          ? `Switch to ${tier.name}`
                          : `Upgrade to ${tier.name}`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* FAQs */}
        <div className={styles.profile__faqs}>
          <h3 className={styles['profile__faqs-title']}>Frequently Asked Questions</h3>
          <div className={styles['profile__faqs-grid']}>
            {FAQS.map((faq, index) => (
              <div key={index} className={styles['profile__faq-card']}>
                <h4 className={styles['profile__faq-question']}>{faq.question}</h4>
                <p className={styles['profile__faq-answer']}>{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
