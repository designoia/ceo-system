'use client';

import React from 'react';
import { AlarmClock } from 'lucide-react';
import { useStore } from '@/lib/store';
import { Task } from '@/lib/types';
import { tomorrowOf, useToday } from './TaskParts';
import { toastStore } from '@/lib/toast-store';

/** Snooze: push a task to tomorrow or to a date you pick. */
export function SnoozeControl({ task, onDone }: { task: Task; onDone?: () => void }) {
  const { rescheduleTask } = useStore();
  const today = useToday();
  const snooze = (date: string, label: string) => {
    rescheduleTask(task.id, date);
    toastStore.addToast({ type: 'SUCCESS', message: `Snoozed to ${label}`, duration: 2500 });
    onDone?.();
  };
  return (
    <div>
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Snooze</div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => snooze(tomorrowOf(today), 'tomorrow')} className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-semibold text-muted-foreground">
          <AlarmClock className="h-4 w-4" /> Tomorrow
        </button>
        <label className="flex min-h-[40px] items-center gap-2 rounded-full border border-border px-3 text-[13px] font-semibold text-muted-foreground">
          Pick a date
          <input
            type="date"
            min={tomorrowOf(today)}
            aria-label="Snooze until"
            onChange={(e) => e.target.value && snooze(e.target.value, e.target.value)}
            className="bg-transparent text-base text-foreground"
          />
        </label>
      </div>
    </div>
  );
}
