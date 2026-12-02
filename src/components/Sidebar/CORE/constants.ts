import { LayoutDashboard, BarChart3, PiggyBank, Repeat, User } from 'lucide-react';

// Add data (voice, screenshot, form) on Home. Other pages in src/app (expenses, income, EMI,
// investments, …) still exist; add entries here to show them in the sidebar.
export const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: LayoutDashboard },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/savings', label: 'Savings', icon: PiggyBank },
  { href: '/subscriptions', label: 'Subscriptions', icon: Repeat },
  { href: '/profile', label: 'Profile', icon: User }
];
