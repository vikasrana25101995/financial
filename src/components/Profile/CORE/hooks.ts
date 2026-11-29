import { useState, useEffect, useCallback } from 'react';
import { ProfileService } from './services';
import { ProfileActions } from './actions';
import { Profile, ProfileFormData, BillingCycle } from './types';
import { toast } from 'sonner';

export function useProfile() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingPlan, setUpdatingPlan] = useState(false);
  const [billingCycle, setBillingCycle] = useState<BillingCycle>('Monthly');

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

  const handleSubscribe = async (planId: string) => {
    try {
      setUpdatingPlan(true);
      const updated = await service.updateSubscriptionPlan(planId);
      setProfile(updated);
      toast.success(`Plan updated successfully to ${planId}!`);
      actions.notifyUpdate();
      return true;
    } catch (e) {
      toast.error('Failed to update subscription plan');
      return false;
    } finally {
      setUpdatingPlan(false);
    }
  };

  const format = (value: number) => {
    const curr = profile?.currency || 'INR';
    return new Intl.NumberFormat(curr === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: curr,
      minimumFractionDigits: value % 1 === 0 ? 0 : 2,
      maximumFractionDigits: 2
    }).format(value);
  };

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
    billingCycle,
    setBillingCycle,
    updateProfile: handleUpdateProfile,
    subscribe: handleSubscribe,
    format
  };
}
