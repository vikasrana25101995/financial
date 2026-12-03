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

// Monthly OpenAI uses per plan, enforced by src/lib/ai-limits.ts. Why these numbers: requirements-ai-limits.md.
export type AiKind = 'snapshot' | 'voice' | 'text' | 'insights';
export type Tier = 'Starter' | 'Pro' | 'Premium';

export const AI_LIMITS: Record<Tier, Record<AiKind, number>> = {
  Starter: { snapshot: 10, voice: 30, text: 100, insights: 0 },
  Pro: { snapshot: 60, voice: 150, text: 2000, insights: 100 },
  Premium: { snapshot: 200, voice: 400, text: 2000, insights: 300 },
};

// Pricing card lines, built from AI_LIMITS so the cards always match what the server enforces.
const limitLines = (tier: Tier) => {
  const l = AI_LIMITS[tier];
  const n = (v: number) => v.toLocaleString('en-IN');
  return [
    `${n(l.snapshot)} bill & receipt scans / month`,
    `${n(l.text)} AI voice & SMS reads / month`,
    `${n(l.voice)} Brave & Firefox voice notes / month`,
    ...(l.insights > 0 ? [`${n(l.insights)} AI insights / month`] : []),
  ];
};

// Prices are in INR. Paid plan ids must match the keys in src/lib/razorpay.ts.
export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'Starter',
    name: 'Starter',
    priceMonthly: 0,
    priceYearly: 0,
    description: 'Everything you need to start tracking where your money goes.',
    features: [
      'Income & expense tracking',
      'Quick add by voice, photo or form',
      'Dashboard overview',
      'Any currency',
      ...limitLines('Starter'),
    ]
  },
  {
    id: 'Pro',
    name: 'Pro',
    priceMonthly: 149,
    priceYearly: 1199,
    description: 'Plan ahead and know what you can safely spend.',
    features: [
      'Everything in Starter',
      '6-week money plan',
      '"Can I afford this?" checker',
      'Savings goals & future purchases',
      'EMI and subscription tracking',
      ...limitLines('Pro'),
    ],
    isPopular: true,
    badge: 'Most popular'
  },
  {
    id: 'Premium',
    name: 'Premium',
    priceMonthly: 299,
    priceYearly: 2399,
    description: 'The full toolkit, with AI insights and deeper reports.',
    features: [
      'Everything in Pro',
      'AI money insights',
      'Investments & debt tracking',
      'Detailed reports',
      'Auto-import from bank SMS',
      'Priority support',
      ...limitLines('Premium'),
    ],
    badge: 'Best value'
  }
];

export const FAQS: FAQItem[] = [
  {
    question: 'Can I change or cancel my plan anytime?',
    answer: 'Yes. Upgrade, switch or cancel any time from your profile. Payments are handled securely by Razorpay.'
  },
  {
    question: 'Is my financial data secure?',
    answer: 'Absolutely. Bank-grade TLS encryption, tenant-isolated queries, and strict authentication ensure your financial ledgers remain confidential.'
  },
  {
    question: 'Do you offer a money-back guarantee?',
    answer: 'Yes, we provide a 14-day hassle-free money-back guarantee on all paid tiers. If you are not satisfied, reach out for a full refund.'
  }
];
