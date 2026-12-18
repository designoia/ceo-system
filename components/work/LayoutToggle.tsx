'use client';

import React from 'react';
import { LayoutGrid, List } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useLayoutMode } from '@/lib/hooks/useLayoutMode';

/** Small List / Boxes switch for the top of a page. */
export function LayoutToggle({ className }: { className?: string }) {
  const [mode, setMode] = useLayoutMode();
  const opt = (m: 'list' | 'boxes', label: string, Icon: typeof List) => (
    <button
      type="button"
      role="radio"
      aria-checked={mode === m}
      aria-label={`${label} layout`}
      onClick={() => setMode(m)}
      className={cn(
        'flex min-h-[40px] items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors',
        mode === m ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
      )}
    >
      <Icon className="h-4 w-4" />
      <span>{label}</span>
    </button>
  );
  return (
    <div role="radiogroup" aria-label="Layout" data-testid="layout-toggle" className={cn('inline-flex items-center gap-0.5 rounded-full border border-border p-0.5', className)}>
      {opt('list', 'List', List)}
      {opt('boxes', 'Boxes', LayoutGrid)}
    </div>
  );
}
