import React from 'react';
import { ArrowUp, Mic, Camera } from 'lucide-react';

// Example entries shown on the brand panel
const SAMPLES = [
  { Icon: Mic, title: '“Chai 40 rupees”', sub: 'Speak · logged to Food', amount: '₹40', solid: true },
  { Icon: Camera, title: 'Grocery receipt', sub: 'Snap · logged to Grocery', amount: '₹1,200', solid: false },
];

// Split auth layout: dark green brand panel (left, or a strip on phones) + the form (right).
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full grid grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-2">
      <aside className="relative overflow-hidden bg-primary text-primary-foreground px-6 py-6 lg:px-14 lg:py-12 flex flex-col justify-between gap-6">
        {/* Decorative rings */}
        <span aria-hidden className="pointer-events-none absolute -right-24 -top-40 hidden h-[34rem] w-[34rem] rounded-full border border-white/10 lg:block" />
        <span aria-hidden className="pointer-events-none absolute -right-8 -top-20 hidden h-[22rem] w-[22rem] rounded-full border border-white/10 lg:block" />

        <div className="relative flex items-center gap-2.5 font-display text-lg font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-primary">
            <ArrowUp className="h-4 w-4" strokeWidth={2.5} />
          </span>
          AntiGravity Finance
        </div>

        <div className="relative hidden lg:block max-w-lg">
          <h1 className="font-display text-6xl font-bold leading-[1.05] tracking-tight">Every rupee, in under 5 seconds.</h1>
          <p className="mt-5 text-lg text-white/75">Say it, snap it, or type it. We sort the rest.</p>
          <div className="mt-10 flex max-w-md flex-col gap-2.5">
            {SAMPLES.map(({ Icon, title, sub, amount, solid }) => (
              <div key={title} className="flex items-center gap-3.5 rounded-xl bg-white/[0.07] px-4 py-3.5">
                <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${solid ? 'bg-white text-primary' : 'bg-white/10'}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{title}</p>
                  <p className="text-sm text-white/70">{sub}</p>
                </div>
                <span className="font-display font-bold">{amount}</span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative hidden lg:flex items-baseline gap-3 text-sm text-white/75">
          Today <span className="font-display text-3xl font-bold text-white">₹1,240</span> across 4 entries
        </p>
      </aside>

      <main className="flex lg:items-center justify-center px-6 py-10 bg-background">
        <div className="w-full max-w-[400px] space-y-6">
          <div className="space-y-2">
            <h2 className="font-display text-4xl font-bold tracking-tight">{title}</h2>
            <p className="text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
