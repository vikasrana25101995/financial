import { Profile } from '@/lib/db';

export type { Profile };

export interface ProfileFormData {
  full_name: string;
  currency: string;
}

export type BillingCycle = 'Monthly' | 'Yearly';

export interface PricingTier {
  id: string;
  name: string;
  priceMonthly: number;
  priceYearly: number;
  description: string;
  features: string[];
  isPopular?: boolean;
  badge?: string;
}

export interface FAQItem {
  question: string;
  answer: string;
}
