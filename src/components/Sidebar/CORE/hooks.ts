import { useState, useEffect } from 'react';
import { SidebarActions } from './actions';
import { db } from '@/lib/db';

export function useSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const actions = new SidebarActions();

  const [plan, setPlan] = useState('');

  useEffect(() => {
    actions.initTheme();
    if (typeof window !== 'undefined') {
      setIsDark(document.documentElement.classList.contains('dark'));
    }
    // Plan label under the user's name; refreshed when the Profile page changes the plan.
    const loadPlan = () => db.getProfile().then(p => setPlan(p.plan), () => {});
    loadPlan();
    window.addEventListener('pf_data_updated', loadPlan);
    return () => window.removeEventListener('pf_data_updated', loadPlan);
  }, []);

  const handleToggleTheme = () => {
    actions.toggleTheme();
    if (typeof window !== 'undefined') {
      setIsDark(document.documentElement.classList.contains('dark'));
    }
  };

  const handleToggleMobileMenu = () => {
    actions.toggleMobileMenu(isOpen, setIsOpen);
  };

  return {
    isOpen,
    isDark,
    plan,
    toggleTheme: handleToggleTheme,
    toggleMobileMenu: handleToggleMobileMenu,
    closeMobileMenu: () => setIsOpen(false)
  };
}
