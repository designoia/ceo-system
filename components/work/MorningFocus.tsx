'use client';

import React, { useState } from 'react';
import { Sunrise } from 'lucide-react';
import { TaskRow } from './TaskParts';
import { Task } from '@/lib/types';
import { useTopThree } from '@/lib/hooks/useTopThree';
import { TodayTable } from './TodayTable';
import { TodayBoxes } from './TodayBoxes';
import { CardGrid } from './TaskCard';

/**
 * Before noon: only your Top 3 for today, plus a count of everything else.
 * (Replaces the old "Morning Briefing" pop-up.)
 */
export function MorningFocus({ onOpenTask, compact = false, showAll = false, boxes = false }: { onOpenTask: (t: Task) => void; compact?: boolean; showAll?: boolean; boxes?: boolean }) {
  const { tops, others, fromFallback } = useTopThree();
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="space-y-3">
      <div className="surface-1 rounded-xl border border-border p-3.5">
        <div className="mb-2.5 flex items-center gap-2">
          <Sunrise className="h-4 w-4 text-amber-500" />
          <h2 className="text-[15px] font-bold">Good morning — your Top {tops.length > 0 ? tops.length : 3} for today</h2>
        </div>
        {tops.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">
            Nothing planned for today yet. Add something in Quick Add, or pick tomorrow’s Top 3 in the Nightly Review.
          </p>
        ) : (
          boxes ? (
            <CardGrid tasks={tops} onOpen={onOpenTask} />
          ) : (
            <div className="space-y-2">
              {tops.map((t) => (
                <TaskRow key={t.id} task={t} onOpen={onOpenTask} compact={compact} showCalendar={!compact} />
              ))}
            </div>
          )
        )}
        {fromFallback && tops.length > 0 && (
          <p className="mt-2 text-[11px] text-muted-foreground">You didn’t pick a Top 3 last night, so these are your highest-priority tasks.</p>
        )}
        {others.length > 0 && (
          <div className="mt-3 flex items-center justify-between text-[13px] text-muted-foreground">
            <span>+ {others.length} other task{others.length === 1 ? '' : 's'} today</span>
            {showAll && (
              <button onClick={() => setExpanded((v) => !v)} className="min-h-[40px] font-semibold text-primary">
                {expanded ? 'Hide' : 'Show all'}
              </button>
            )}
          </div>
        )}
      </div>
      {showAll && expanded && (boxes ? <TodayBoxes onOpenTask={onOpenTask} /> : <TodayTable onOpenTask={onOpenTask} />)}
    </section>
  );
}
