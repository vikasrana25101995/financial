'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Sun, Moon, LogOut, Menu, X } from 'lucide-react';
import { useSidebar } from './CORE/hooks';
import { NAV_ITEMS } from './CORE/constants';
import styles from './STYLE/index.module.scss';
import { useAuth } from '@/lib/auth-context';

export default function Sidebar() {
  const pathname = usePathname();
  const { isOpen, isDark, plan, toggleTheme, toggleMobileMenu, closeMobileMenu } = useSidebar();
  const { user, logout } = useAuth();
  const name = user?.fullName || user?.email || '';

  return (
    <>
      {/* Mobile Menu Toggle Button */}
      <button
        onClick={toggleMobileMenu}
        className="fixed top-4 left-4 z-50 p-2 bg-card rounded-md border border-border lg:hidden shadow-sm"
        aria-label="Toggle Navigation Menu"
      >
        {isOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </button>

      {/* Mobile Drawer Overlay */}
      {isOpen && (
        <div
          onClick={closeMobileMenu}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Wrapper */}
      <aside
        className={`${styles.sidebar} fixed inset-y-0 left-0 z-45 transform ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0 lg:static lg:flex lg:h-screen lg:z-auto`}
      >
        {/* Sidebar Header */}
        <div className={styles.sidebar__header}>
          <Link href="/" className={styles.sidebar__logo} onClick={closeMobileMenu}>
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-emerald-500 to-emerald-700" aria-hidden />
            Finance
          </Link>
        </div>

        {/* Sidebar Navigation */}
        <nav className={styles.sidebar__nav}>
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={closeMobileMenu}
                className={`${styles.sidebar__item} ${
                  isActive ? styles['sidebar__item--active'] : ''
                }`}
              >
                <Icon className={styles.sidebar__icon} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className={styles.sidebar__footer}>
          {/* Who is signed in, and their plan */}
          <Link href="/profile" onClick={closeMobileMenu} className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 font-bold text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">
              {name.charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">{name}</span>
              {plan && <span className="block text-xs text-muted-foreground">{plan === 'Starter' ? 'Free' : plan} plan</span>}
            </span>
          </Link>

          <div className="flex items-center">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-md hover:bg-accent text-muted-foreground hover:text-accent-foreground transition-colors"
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            >
              {isDark ? <Sun className="h-5 w-5 text-amber-500" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              onClick={async () => {
                const res = await logout();
                if (res.success) {
                  // toast is triggered inside logout or we can show success
                }
              }}
              className="p-2 rounded-md hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
              title="Log Out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
