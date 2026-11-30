import { useState, useEffect, useCallback } from 'react';
import { ProfileService } from './services';
import { ProfileActions } from './actions';
import { Profile, ProfileFormData } from './types';
import { startCheckout, openBillingPortal } from '@/lib/billing-actions';
import { toast } from 'sonner';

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

  // Leaves the page: Stripe Checkout for a first subscription, the Stripe portal to switch or cancel.
  const goToBilling = async (planId?: string) => {
    try {
      setUpdatingPlan(true);
      window.location.href = planId ? await startCheckout(planId) : await openBillingPortal();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not open billing. Please try again.');
      setUpdatingPlan(false);
    }
  };

  // Plan prices are USD whatever currency the user tracks their money in.
  const format = (value: number) => `$${value}`;

  useEffect(() => {
    loadProfile();

    const checkout = new URLSearchParams(window.location.search).get('checkout');
    if (checkout === 'success') toast.success('Payment received! Your plan will update in a few seconds.');
    if (checkout) window.history.replaceState(null, '', '/profile');
    // The webhook can land just after Stripe redirects back, so refresh once more.
    const refresh = checkout === 'success' ? setTimeout(() => loadProfile(true), 4000) : undefined;

    const handleDataUpdate = () => {
      loadProfile(true);
    };

    if (typeof window !== 'undefined') {
      window.addEventListener('pf_data_updated', handleDataUpdate);
      return () => {
        clearTimeout(refresh);
        window.removeEventListener('pf_data_updated', handleDataUpdate);
      };
    }
  }, [loadProfile]);

  return {
    profile,
    loading,
    saving,
    updatingPlan,
    updateProfile: handleUpdateProfile,
    goToBilling,
    format
  };
}
