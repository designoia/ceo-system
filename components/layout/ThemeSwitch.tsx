'use client';

import React, { useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTheme } from '@/lib/hooks/useTheme';
import { ThemeChoice } from '@/lib/theme';

const OPTIONS: { id: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { id: 'light', label: 'Light', Icon: Sun },
  { id: 'dark', label: 'Dark', Icon: Moon },
  { id: 'system', label: 'System', Icon: Monitor },
];

/** Full three-way switch (Settings). */
export function ThemeSegmented({ className }: { className?: string }) {
  const [theme, setTheme] = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" data-testid="theme-segmented" className={cn('inline-flex rounded-full border border-border p-0.5', className)}>
      {OPTIONS.map(({ id, label, Icon }) => (
        <button
          key={id}
          role="radio"
          aria-checked={theme === id}
          onClick={() => setTheme(id)}
          className={cn('flex min-h-[40px] items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition-colors', theme === id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          <Icon className="h-4 w-4" />
          {label}
        </button>
      ))}
    </div>
  );
}

/** Small icon button with a menu (header). */
export function ThemeMenu() {
  const [theme, setTheme] = useTheme();
  const [open, setOpen] = useState(false);
  const Current = (OPTIONS.find((o) => o.id === theme) ?? OPTIONS[1]).Icon;
  return (
    <div className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label="Theme"
        aria-haspopup="menu"
        aria-expanded={open}
        data-testid="theme-menu-button"
        className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <Current className="h-4 w-4" />
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div role="menu" className="surface-2 absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-xl border border-border p-1 shadow-xl">
            {OPTIONS.map(({ id, label, Icon }) => (
              <button
                key={id}
                role="menuitemradio"
                aria-checked={theme === id}
                onClick={() => { setTheme(id); setOpen(false); }}
                className="flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-3 text-left text-sm font-medium hover:bg-secondary"
              >
                <Icon className="h-4 w-4" />
                {label}
                {theme === id && <Check className="ml-auto h-4 w-4 text-primary" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
