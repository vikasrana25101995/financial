import { useState, useEffect, useCallback } from 'react';
import { ProfileService } from './services';
import { ProfileActions } from './actions';
import { Profile, ProfileFormData } from './types';
import { startCheckout, cancelPlan, refreshPlan } from '@/lib/billing-actions';
import { toast } from 'sonner';
import type { Billing } from '@/lib/razorpay';

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => {
      open(): void;
      on(event: 'payment.failed', cb: (r: { error: { description?: string } }) => void): void;
    };
  }
}

// Razorpay's checkout popup ships only as a hosted script; load it the first time it's needed.
function loadRazorpayScript(): Promise<void> {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'https://checkout.razorpay.com/v1/checkout.js';
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Could not load Razorpay checkout. Check your connection.'));
    document.body.appendChild(s);
  });
}

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);

  const service = new ProfileService();
  const actions = new ProfileActions();

  const loadProfile = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true);
      const data = await service.getProfile();
      setProfile(data);
    } catch (e) {
      if (!isSilent) toast.error('Failed to load profile settings');
    } finally {
      if (!isSilent) setLoading(false);
    }
  }, []);

  const handleUpdateProfile = async (formData: ProfileFormData) => {
    if (!actions.validate(formData)) return false;
    try {
      setSaving(true);
      const updated = await service.updateProfile({
        full_name: formData.full_name,
        currency: formData.currency
      });
      setProfile(updated);
      toast.success('Profile settings updated successfully');
      actions.notifyUpdate();
      return true;
    } catch (e) {
      toast.error('Failed to update profile settings');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const fail = (e: unknown) => {
    toast.error(e instanceof Error ? e.message : 'Billing is unavailable right now. Please try again.');
    setUpdatingPlan(false);
  };

  const planChanged = async (message: string) => {
    toast.success(message);
    await loadProfile(true);
    actions.notifyUpdate();
    setUpdatingPlan(false);
  };

  // New subscribers pay in Razorpay's checkout popup; existing subscribers switch plan directly.
  const subscribe = async (planId: string, billing: Billing = 'monthly') => {
    try {
      setUpdatingPlan(true);
      const res = await startCheckout(planId, billing);
      if (res.kind === 'changed') return planChanged(res.message);

      await loadRazorpayScript();
      const checkout = new window.Razorpay({
        key: res.keyId,
        subscription_id: res.subscriptionId,
        name: 'AntiGravity Finance',
        description: `${planId} plan, billed ${billing}`,
        prefill: { name: res.name, email: res.email },
        theme: { color: '#059669' },
        handler: async () => {
          await refreshPlan();
          planChanged(`Payment received. Welcome to ${planId}!`);
        },
        modal: { ondismiss: () => setUpdatingPlan(false) },
      });
      // The popup lets the user retry; tell them why this attempt failed.
      checkout.on('payment.failed', (r) => toast.error(r.error.description || 'Payment failed. Please try again.'));
      checkout.open();
    } catch (e) {
      fail(e);
    }
  };

  const cancel = async () => {
    if (!window.confirm('Cancel your subscription? You keep your plan until the end of the period you paid for.')) return;
    try {
      setUpdatingPlan(true);
      planChanged(await cancelPlan());
    } catch (e) {
      fail(e);
    }
  };

  // Plan prices are INR whatever currency the user tracks their money in.
  const format = (value: number) => `₹${value.toLocaleString('en-IN')}`;

  useEffect(() => {
    loadProfile();

    const handleDataUpdate = () => {
      loadProfile(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pf_data_updated', handleDataUpdate);
      return () => window.removeEventListener('pf_data_updated', handleDataUpdate);
    }
  }, [loadProfile]);

  return {
    profile,
    loading,
    saving,
    updatingPlan,
    updateProfile: handleUpdateProfile,
    subscribe,
    cancel,
    format
  };
}
