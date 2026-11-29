import { LayoutDashboard, User } from 'lucide-react';

// Simplified app: add data (voice, screenshot, form) on Home. The other pages still exist in
// src/app; add their entries back here to show them in the sidebar again.
export const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: LayoutDashboard },
  { href: '/profile', label: 'Profile', icon: User }
];
