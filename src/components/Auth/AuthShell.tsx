import React from 'react';
import { Wallet, Mic, Camera, PenLine } from 'lucide-react';

// Split auth layout: emerald brand panel (left, or a strip on phones) + the form (right).
export default function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen w-full grid grid-rows-[auto_1fr] lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="bg-emerald-900 text-emerald-50 px-6 py-6 lg:px-12 lg:py-12 flex flex-col justify-between gap-6">
        <div className="flex items-center gap-2 font-semibold">
          <span className="h-8 w-8 rounded-lg bg-emerald-700 flex items-center justify-center"><Wallet className="h-4 w-4" /></span>
          AntiGravity Finance
        </div>

        <div className="hidden lg:block max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">Every rupee, in under 5 seconds.</h1>
          <p className="mt-3 text-emerald-200">Say it, snap it, or type it. We sort the rest.</p>
          <div className="mt-8 flex gap-3">
            {[{ Icon: Mic, label: 'Speak' }, { Icon: Camera, label: 'Snap' }, { Icon: PenLine, label: 'Type' }].map(({ Icon, label }) => (
              <span key={label} className="flex items-center gap-2 rounded-full bg-emerald-800/70 px-3 py-1.5 text-sm">
                <Icon className="h-4 w-4 text-emerald-300" /> {label}
              </span>
            ))}
          </div>
        </div>

        <div className="hidden lg:block rounded-xl bg-white/5 border border-white/10 p-4 max-w-xs">
          <p className="text-xs text-emerald-300">Today</p>
          <p className="text-2xl font-semibold">₹1,240 <span className="text-sm font-normal text-emerald-300">· 4 entries</span></p>
        </div>
      </aside>

      <main className="flex lg:items-center justify-center px-6 py-8 lg:py-10 bg-background">
        <div className="w-full max-w-sm space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-2xl font-semibold tracking-tight">{title}</h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
