'use client';

import React from 'react';
import { Bot, Pause, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { Task, RepeatRule, RepeatType } from '@/lib/types';
import { DOW, REPEAT_LABELS, describeRepeat, habitStats } from '@/lib/repeat';
import { CLAUDE_NAMES } from '@/lib/for-claude/client';
import { useToday } from '@/lib/hooks/useToday';

const chip = (active: boolean) =>
  cn('min-h-[40px] rounded-full border px-4 text-[13px] font-semibold transition-colors', active ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground');

/** Repeat: Daily · Weekdays · Weekly (pick days) · Monthly. One task, shown once on each due day. */
export function RepeatEditor({ task }: { task: Task }) {
  const { updateTask } = useStore();
  const today = useToday();
  const rule = task.repeat;

  const set = (r: RepeatRule | undefined) => updateTask(task.id, { repeat: r });
  const choose = (type: RepeatType | null) => {
    if (!type) return set(undefined);
    const base: RepeatRule = { ...(rule ?? { startDate: today }), type };
    if (type === 'WEEKLY' && !base.days?.length) base.days = [new Date(today + 'T00:00:00').getDay()];
    if (type === 'MONTHLY' && !base.dayOfMonth) base.dayOfMonth = new Date(today + 'T00:00:00').getDate();
    set(base);
  };
  const toggleDay = (i: number) => {
    if (!rule) return;
    const days = new Set(rule.days ?? []);
    if (days.has(i)) days.delete(i);
    else days.add(i);
    if (days.size === 0) return; // keep at least one day
    set({ ...rule, days: Array.from(days).sort() });
  };

  return (
    <div>
      <div className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Repeat</div>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Repeat">
        <button type="button" role="radio" aria-checked={!rule} className={chip(!rule)} onClick={() => choose(null)}>Never</button>
        {(Object.keys(REPEAT_LABELS) as RepeatType[]).map((t) => (
          <button key={t} type="button" role="radio" aria-checked={rule?.type === t} className={chip(rule?.type === t)} onClick={() => choose(t)}>
            {REPEAT_LABELS[t]}
          </button>
        ))}
      </div>

      {rule?.type === 'WEEKLY' && (
        <div className="mt-2 flex flex-wrap gap-1.5" aria-label="Days of the week">
          {DOW.map((d, i) => (
            <button key={d} type="button" aria-pressed={!!rule.days?.includes(i)} onClick={() => toggleDay(i)} className={cn(chip(!!rule.days?.includes(i)), 'px-3')}>
              {d}
            </button>
          ))}
        </div>
      )}
      {rule?.type === 'MONTHLY' && (
        <label className="mt-2 flex items-center gap-2 text-[13px] text-muted-foreground">
          On day
          <input
            type="number"
            min={1}
            max={31}
            value={rule.dayOfMonth ?? 1}
            onChange={(e) => set({ ...rule, dayOfMonth: Math.min(31, Math.max(1, Number(e.target.value) || 1)) })}
            className="min-h-[40px] w-20 rounded-lg border border-border bg-transparent px-2 text-base text-foreground"
          />
          of the month
        </label>
      )}

      {rule && (
        <div className="mt-3 space-y-2.5 rounded-xl border border-border p-3">
          <div className="flex items-center justify-between gap-2 text-[13px]">
            <span className="text-muted-foreground">
              {describeRepeat(rule)} · streak {habitStats(task, today).streak}
            </span>
            <button type="button" onClick={() => set({ ...rule, paused: !rule.paused })} className="flex min-h-[40px] items-center gap-1.5 font-semibold text-primary">
              {rule.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
              {rule.paused ? 'Resume' : 'Pause'}
            </button>
          </div>
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-muted-foreground">
              <Bot className="h-4 w-4" /> Give to Claude every due day at 7:30 AM IST
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={chip(!rule.claude)} onClick={() => set({ ...rule, claude: undefined })}>Off</button>
              {CLAUDE_NAMES.map((c) => (
                <button key={c} type="button" className={chip(rule.claude === c)} onClick={() => set({ ...rule, claude: c })}>{c}</button>
              ))}
            </div>
            {rule.claude && (
              <p className="mt-1.5 text-[11px] text-muted-foreground">
                One row per day goes to the For Claude sheet while the app is open after 7:30 AM IST. When Claude marks it Done, that day turns green.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
