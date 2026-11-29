'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Sparkles, 
  ShieldCheck, 
  ArrowRight, 
  CheckCircle2, 
  TrendingUp, 
  ShoppingBag, 
  Calendar, 
  Zap, 
  DollarSign,
  PieChart as PieIcon,
  ChevronRight,
  Layers
} from 'lucide-react';

export default function LandingPage() {
  const [samplePrice, setSamplePrice] = useState(450);

  // Dynamic quick simulation
  const mockIncome = 4500;
  const mockFixed = 2100;
  const mockSavings = 900;
  const mockDiscretionary = mockIncome - mockFixed - mockSavings; // 1500
  const isSafe = samplePrice <= mockDiscretionary;
  const bufferLeft = Math.max(0, mockDiscretionary - samplePrice);

  return (
    <div className="min-h-screen bg-background text-foreground selection:bg-primary/20">
      
      {/* Navigation Bar */}
      <header className="border-b border-border/40 backdrop-blur-md sticky top-0 z-50 bg-background/80">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-black text-xl tracking-tight">
            <span className="text-2xl">🪙</span>
            <span className="bg-gradient-to-r from-emerald-500 via-primary to-violet-500 bg-clip-text text-transparent">
              MoneyPlan
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/auth"
              className="text-sm font-semibold text-muted-foreground hover:text-foreground transition-colors"
            >
              Sign In
            </Link>
            <Link
              href="/onboarding"
              className="text-xs sm:text-sm font-bold bg-primary text-primary-foreground px-4 py-2 rounded-xl shadow-md hover:bg-primary/90 transition-all"
            >
              Start 3-Minute Setup 🚀
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 px-6">
        {/* Ambient background glows */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-primary/10 rounded-full blur-[140px] pointer-events-none" />

        <div className="max-w-4xl mx-auto text-center space-y-6 relative z-10">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/30 bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider animate-in fade-in duration-500">
            <Sparkles className="h-3.5 w-3.5" />
            <span>The Anti-Budgeting Money Planner</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-black tracking-tight text-foreground leading-[1.1]">
            Stop wondering <span className="bg-gradient-to-r from-emerald-500 via-teal-400 to-primary bg-clip-text text-transparent">"Can I afford this?"</span>
          </h1>

          <p className="text-lg sm:text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            A personalized 6-week money plan and instant affordability checker that shows you exactly what you can safely spend without risking upcoming bills.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
            <Link
              href="/onboarding"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-8 py-4 bg-primary text-primary-foreground font-bold text-base rounded-2xl shadow-xl hover:scale-105 hover:shadow-primary/25 transition-all"
            >
              Build My 6-Week Money Plan <ArrowRight className="h-5 w-5" />
            </Link>

            <Link
              href="/affordability"
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-4 bg-muted/60 hover:bg-muted text-foreground font-semibold text-base rounded-2xl border border-border transition-all"
            >
              Test Affordability Simulator
            </Link>
          </div>

          <div className="flex items-center justify-center gap-6 pt-4 text-xs font-semibold text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Free to test
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> No bank login needed
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> 3-minute setup
            </span>
          </div>

        </div>
      </section>

      {/* Interactive Sample Demo Section */}
      <section className="py-16 px-6 max-w-5xl mx-auto">
        <div className="bg-card border border-border/80 rounded-3xl p-6 sm:p-10 shadow-xl relative overflow-hidden backdrop-blur-lg">
          
          <div className="text-center max-w-xl mx-auto mb-8 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground">
              Try It Live: See How The Affordability Engine Works
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Slide the price below to see real-time safe spend calculations.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center">
            
            {/* Input Slider */}
            <div className="space-y-5">
              <div>
                <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block mb-2">
                  Sample Planned Purchase Price: ${samplePrice}
                </label>
                <input
                  type="range"
                  min="50"
                  max="2500"
                  step="50"
                  value={samplePrice}
                  onChange={(e) => setSamplePrice(Number(e.target.value))}
                  className="w-full accent-primary h-2 bg-muted rounded-lg cursor-pointer"
                />
                <div className="flex justify-between text-xs text-muted-foreground mt-1">
                  <span>$50</span>
                  <span>$1,250</span>
                  <span>$2,500</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-muted/40 border border-border text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Baseline Monthly Income:</span>
                  <span className="font-semibold text-foreground">${mockIncome.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Essential Bills & Commitments:</span>
                  <span className="font-semibold text-amber-500">-${mockFixed.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Target Monthly Savings (20%):</span>
                  <span className="font-semibold text-violet-500">-${mockSavings.toLocaleString()}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-1.5 font-bold">
                  <span className="text-foreground">Discretionary Spend Capacity:</span>
                  <span className="text-emerald-500">${mockDiscretionary.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Live Verdict Card */}
            <div className={`p-6 rounded-2xl border transition-all ${
              isSafe 
                ? 'bg-emerald-500/10 border-emerald-500/30' 
                : 'bg-red-500/10 border-red-500/30'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                <span className={`text-xs font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                  isSafe ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'
                }`}>
                  {isSafe ? '🟢 GREEN: SAFE TO BUY' : '🔴 RED: CANNOT SAFELY AFFORD'}
                </span>
              </div>

              <h3 className="text-xl font-bold text-foreground">
                {isSafe ? 'Safe to buy without guilt!' : 'Hold off or save weekly first.'}
              </h3>

              <p className="text-xs sm:text-sm text-foreground/80 mt-2 leading-relaxed">
                {isSafe 
                  ? `Purchasing this $${samplePrice} item leaves you with a comfortable $${bufferLeft.toLocaleString()} cushion for the month while keeping all bills and savings 100% funded.`
                  : `This $${samplePrice} item exceeds your monthly safe discretionary limit of $${mockDiscretionary.toLocaleString()} and would cut into essential living expenses.`}
              </p>

              <div className="mt-4 pt-4 border-t border-border/60">
                <Link
                  href="/onboarding"
                  className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                >
                  Personalize with your real numbers <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* 3-Pillar Value Grid */}
      <section className="py-16 px-6 max-w-6xl mx-auto">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
          <h2 className="text-3xl font-extrabold text-foreground">How MoneyPlan Helps You Spend Guilt-Free</h2>
          <p className="text-sm text-muted-foreground">Three simple pillars that replace tedious manual spreadsheets.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
            <div className="p-3 w-fit bg-emerald-500/10 text-emerald-500 rounded-xl">
              <Calendar className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">1. 6-Week Money Plan</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Know your exact weekly safe spend allowance. We calculate how much you can spend every 7 days without running out of cash before your next payday.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
            <div className="p-3 w-fit bg-primary/10 text-primary rounded-xl">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">2. "Can I Afford This?"</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Before swiping your card on a gadget, holiday, or dinner, get an instant Green/Yellow/Red verdict with the mathematical reason behind it.
            </p>
          </div>

          <div className="p-6 rounded-2xl bg-card border border-border shadow-sm space-y-3">
            <div className="p-3 w-fit bg-violet-500/10 text-violet-500 rounded-xl">
              <ShoppingBag className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">3. Future Purchases Wishlist</h3>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Queue the items you want to buy with target dates. We calculate when your cash balance safely unlocks each purchase automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Footer CTA */}
      <footer className="border-t border-border py-12 px-6 text-center space-y-4">
        <h3 className="text-2xl font-bold text-foreground">Ready to take control of your spending?</h3>
        <p className="text-xs text-muted-foreground max-w-md mx-auto">
          Takes less than 3 minutes to setup. No credit card or bank login required.
        </p>
        <div>
          <Link
            href="/onboarding"
            className="inline-flex items-center gap-2 px-8 py-3.5 bg-primary text-primary-foreground font-bold text-sm rounded-xl shadow-lg hover:scale-105 transition-all"
          >
            Get Started Now <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <p className="text-[11px] text-muted-foreground pt-6">
          © {new Date().getFullYear()} MoneyPlan. Built for smart personal money planning.
        </p>
      </footer>

    </div>
  );
}
