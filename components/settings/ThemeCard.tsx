'use client';

import React from 'react';
import { Palette } from 'lucide-react';
import { ThemeSegmented } from '@/components/layout/ThemeSwitch';

export function ThemeCard() {
  return (
    <section className="surface-1 rounded-2xl border border-border p-5" aria-label="Theme">
      <div className="mb-3 flex items-center gap-2">
        <Palette className="h-4 w-4 text-primary" />
        <h3 className="text-sm font-bold">Theme</h3>
      </div>
      <p className="mb-3 text-sm text-muted-foreground">Light, Dark, or System (follows your phone or computer). Saved on this device.</p>
      <ThemeSegmented />
    </section>
  );
}
