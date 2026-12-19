'use client';

import React, { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { useToday } from '@/lib/hooks/useToday';
import { useToggleRepeatDay } from '@/lib/hooks/useRepeat';
import { describeRepeat, habitCell, habitStats, isRepeating, lastDays } from '@/lib/repeat';
import { TaskSheet } from '@/components/work/TaskSheet';
import { Counts } from './SheetTrackerView';
import { CellColor, ColorGrid, GridRow } from './ColorGrid';

const MAP: Record<string, CellColor> = { done: 'green', missed: 'red', pending: 'pending', off: 'grey' };

/** My habits: one row per repeating task, one column per day. Green done · red due but not done · grey not due or paused. */
export function HabitsView() {
  const { tasks } = useStore();
  const today = useToday();
  const toggle = useToggleRepeatDay();
  const [span, setSpan] = useState<14 | 30>(30);
  const [openId, setOpenId] = useState<string | null>(null);
  const habits = useMemo(() => tasks.filter(isRepeating), [tasks]);
  const dates = useMemo(() => lastDays(today, span), [today, span]);

  const rows: GridRow[] = habits.map((t) => {
    const st = habitStats(t, today);
    return {
      key: t.id,
      name: t.title,
      cells: dates.map((d) => MAP[habitCell(t, d, today)]),
      // Tapping a cell ticks that day (today or a past day you forgot to tick).
      onCellClick: (i) => dates[i] <= today && toggle(t.id, dates[i]),
      onNameClick: () => setOpenId(t.id),
      meta: (
        <span className="flex items-center justify-end gap-3">
          <span className="flex items-center gap-1" title="Streak"><Flame className={cn('h-3.5 w-3.5', st.streak > 0 && 'text-orange-500')} />{st.streak}</span>
          <span className="w-10 text-right font-mono" title="Done, last 30 days">{st.percent === null ? '–' : `${st.percent}%`}</span>
        </span>
      ),
    };
  });

  const counts = { green: 0, yellow: 0, red: 0 };
  habits.forEach((t) => {
    const c = habitCell(t, today, today);
    if (c === 'done') counts.green++;
    else if (c === 'pending' || c === 'missed') counts.red++;
  });

  if (habits.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
        <p className="text-[15px] font-semibold">No repeating tasks yet.</p>
        <p className="mx-auto mt-1 max-w-sm text-sm text-muted-foreground">Open any task and set <b>Repeat</b> (Daily, Weekdays, Weekly or Monthly). It then shows here as a row.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Counts counts={counts} />
        <div className="inline-flex rounded-full border border-border p-0.5" role="radiogroup" aria-label="Days shown">
          {([14, 30] as const).map((n) => (
            <button key={n} role="radio" aria-checked={span === n} onClick={() => setSpan(n)} className={cn('min-h-[36px] rounded-full px-3.5 text-[13px] font-semibold', span === n ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
              {n} days
            </button>
          ))}
        </div>
      </div>
      <ColorGrid dates={dates} rows={rows} today={today} />
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] bg-emerald-500" />done</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] bg-red-500" />due, not done</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] border-2 border-red-500/70" />due today</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-3 rounded-[3px] bg-muted-foreground/30" />not due / paused</span>
        <span>Tap a square to tick that day.</span>
      </div>
      <ul className="space-y-1 text-[12px] text-muted-foreground">
        {habits.map((t) => (
          <li key={t.id}>{t.title} — {describeRepeat(t.repeat!)}{t.repeat?.claude ? ` · Claude: ${t.repeat.claude}` : ''}</li>
        ))}
      </ul>
      <TaskSheet taskId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}
