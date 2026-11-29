'use client';

import React from 'react';
import { useAuth } from '@/lib/auth-context';
import DashboardComponent from '@/components/Dashboard';
import LandingPage from '@/app/landing/page';

export default function Home() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // If user is logged in, show their financial command center dashboard
  // If user is a new visitor, show the high-converting landing page
  if (user) {
    return <DashboardComponent />;
  }

  return <LandingPage />;
}
