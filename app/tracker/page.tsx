'use client';

import React, { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { PageTransition } from '@/components/motion/PageTransition';
import { TRACKERS } from '@/lib/tracker/config';
import { SheetTrackerView } from '@/components/tracker/SheetTrackerView';
import { HabitsView } from '@/components/tracker/HabitsView';

export default function TrackerPage() {
  const [active, setActive] = useState(TRACKERS[0].id);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('tab');
    const hit = TRACKERS.find((t) => t.id === q);
    if (hit) setActive(hit.id);
  }, []);

  const current = TRACKERS.find((t) => t.id === active) ?? TRACKERS[0];

  return (
    <PageTransition className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Tracker</h1>
        <p className="text-sm text-muted-foreground">Colour grids, problems first. Read-only — edit the data in the sheet.</p>
      </div>

      <div className="flex gap-1 overflow-x-auto rounded-xl bg-secondary p-1 [scrollbar-width:none]" role="tablist" aria-label="Trackers">
        {TRACKERS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={current.id === t.id}
            onClick={() => setActive(t.id)}
            className={cn('min-h-[44px] shrink-0 flex-1 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition-colors', current.id === t.id ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground')}
          >
            {t.name}
          </button>
        ))}
      </div>

      {current.kind === 'habits' ? <HabitsView /> : <SheetTrackerView key={current.id} tracker={current} />}
    </PageTransition>
  );
}
