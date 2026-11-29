import { PricingTier, FAQItem } from './types';

export const SUPPORTED_CURRENCIES = [
  { code: 'USD', label: 'USD ($) - US Dollar' },
  { code: 'EUR', label: 'EUR (€) - Euro' },
  { code: 'GBP', label: 'GBP (£) - British Pound' },
  { code: 'INR', label: 'INR (₹) - Indian Rupee' },
  { code: 'CAD', label: 'CAD ($) - Canadian Dollar' },
  { code: 'AUD', label: 'AUD ($) - Australian Dollar' },
  { code: 'JPY', label: 'JPY (¥) - Japanese Yen' }
];

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'Starter',
    name: 'Starter Plan',
    priceMonthly: 0,
    priceYearly: 0,
    description: 'Essential tracking tools for individuals starting their financial planning journey.',
    features: [
      'Track Income & Spends',
      'Basic dashboard overview metrics',
      'Unified database synchronization',
      'Default currency preferences',
    ]
  },
  {
    id: 'Pro',
    name: 'Pro Premium',
    priceMonthly: 9.99,
    priceYearly: 7.99,
    description: 'Dynamic planning tools, calculators, and automated sync for power budgeters.',
    features: [
      'Everything in Basic Plan',
      'Detailed Savings Goals planner',
      'Accumulated & Idle Cash tracking',
      'Real-time Investments portfolio sync',
      'Total monthly active EMI commitment tracking',
      'Advanced multi-column dashboard analytics',
    ],
    isPopular: true,
    badge: 'Popular Choice'
  },
  {
    id: 'Enterprise',
    name: 'Enterprise Elite',
    priceMonthly: 29.99,
    priceYearly: 23.99,
    description: 'Uncapped analytics, multi-entity portfolio sync, and dedicated priority support.',
    features: [
      'Everything in Pro Premium',
      'Multi-currency profile switching',
      'Advanced reports PDF/CSV exports',
      'Custom budget categories & threshold alerts',
      'Dedicated financial account manager',
      '99.9% database availability SLA',
    ],
    badge: 'Ultimate Power'
  }
];

export const FAQS: FAQItem[] = [
  {
    question: 'Can I change or cancel my plan anytime?',
    answer: 'Yes! You can upgrade, downgrade, or cancel your subscription at any time right from your profile. Changes take effect immediately.'
  },
  {
    question: 'Is my financial data secure?',
    answer: 'Absolutely. Bank-grade TLS encryption, tenant-isolated queries, and strict authentication ensure your financial ledgers remain confidential.'
  },
  {
    question: 'Do you offer a money-back guarantee?',
    answer: 'Yes, we provide a 14-day hassle-free money-back guarantee on all paid tiers. If you are not satisfied, reach out for a full refund.'
  },
  {
    question: 'How do annual billing discounts work?',
    answer: 'Choosing the yearly billing cycle saves you 20% compared to standard monthly payments and is billed annually.'
  }
];
