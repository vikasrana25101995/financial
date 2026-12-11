'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import { usePathname } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import FeedbackWidget from '@/components/FeedbackWidget';

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const isAuthRoute = pathname?.startsWith('/auth') || pathname === '/landing' || (pathname === '/' && !user);
  const isOnboarding = pathname === '/onboarding';

  // Loading indicator for active session determination
  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-background text-foreground transition-colors duration-200">
        <div className="relative flex flex-col items-center gap-4">
          {/* Pulsing golden finance coin */}
          <div className="relative flex h-24 w-24 items-center justify-center rounded-full bg-emerald-600/10 shadow-[0_0_60px_rgba(5,150,105,0.2)] border border-emerald-600/20 animate-pulse">
            <span className="text-5xl select-none animate-bounce" style={{ animationDuration: '2s' }}>🪙</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-gradient-to-r from-emerald-600 to-emerald-700 bg-clip-text text-transparent">
            AntiGravity Finance
          </h1>
          <div className="flex items-center gap-2">
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '0ms' }} />
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '150ms' }} />
            <div className="h-1.5 w-1.5 rounded-full bg-emerald-600 animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
          <p className="text-xs text-muted-foreground tracking-widest uppercase">
            Securing your workspace
          </p>
        </div>
      </div>
    );
  }

  // Render auth or landing pages with full viewport and design freedom
  if (isAuthRoute || (!user && (isOnboarding || isAuthRoute))) {
    return (
      <div className="min-h-screen w-full flex bg-background text-foreground relative overflow-hidden">
        <div className="w-full z-10">
          {children}
        </div>
        <FeedbackWidget />
      </div>
    );
  }

  // If onboarding is active with or without sidebar
  if (isOnboarding) {
    return (
      <div className="min-h-screen w-full bg-background text-foreground relative overflow-y-auto">
        {children}
        <FeedbackWidget />
      </div>
    );
  }

  // Render dashboard or regular pages with Sidebar and main padding
  return (
    <>
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-4 pt-16 lg:px-12 lg:py-10 w-full max-w-[1400px] mx-auto">
        {children}
      </main>
      <FeedbackWidget />
    </>
  );
}
