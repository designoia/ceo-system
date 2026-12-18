'use client';

import React from 'react';
import { format, parseISO } from 'date-fns';
import { Task } from '@/lib/types';
import { useTodayRows } from '@/lib/hooks/useTodayRows';
import { CardGrid } from './TaskCard';

/** Home's "Today" in the Boxes layout (the List layout is TodayTable). */
export function TodayBoxes({ onOpenTask }: { onOpenTask: (t: Task) => void }) {
  const { rows, today, done, pending, todo } = useTodayRows();
  return (
    <section className="space-y-3" data-testid="today-boxes">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-1">
        <div className="flex items-baseline gap-2">
          <h2 className="text-[15px] font-bold">Today</h2>
          <span className="text-xs text-muted-foreground">
            {format(parseISO(today), 'EEEE d MMMM')} · {rows.length} task{rows.length === 1 ? '' : 's'}
          </span>
        </div>
        {rows.length > 0 && (
          <span className="text-xs text-muted-foreground">
            {done} done · {pending} pending · {todo} to do
          </span>
        )}
      </div>
      {rows.length === 0 ? (
        <p className="surface-1 rounded-xl border border-border px-4 py-8 text-center text-sm text-muted-foreground">Nothing planned for today. Use Quick Add to add a task.</p>
      ) : (
        <CardGrid tasks={rows} onOpen={onOpenTask} />
      )}
    </section>
  );
}
