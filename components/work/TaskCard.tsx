'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { Task } from '@/lib/types';
import { NO_CAL_COLOR } from '@/lib/work';
import { CheckBox, dateLabel, useCalendarColor, useToday, useToggleTask } from './TaskParts';
import { StatusSelect } from './StatusSelect';

/** Boxes layout: one task as a card. */
export function TaskCard({ task, onOpen }: { task: Task; onOpen: (t: Task) => void }) {
  const { businesses } = useStore();
  const toggle = useToggleTask();
  const today = useToday();
  const color = useCalendarColor();
  const done = task.status === 'DONE';
  const biz = businesses.find((b) => b.code === task.businessCode);
  const label = dateLabel(task.scheduledDate ?? task.dueDate, today);

  return (
    <div data-testid="task-card" className={cn('surface-1 flex flex-col gap-3 rounded-xl border border-border p-3.5', done && 'opacity-60')}>
      <div className="flex items-start gap-3">
        <div className="pt-0.5">
          <CheckBox checked={done} onToggle={() => toggle(task)} color={color(task.businessCode)} />
        </div>
        <button onClick={() => onOpen(task)} className="min-w-0 flex-1 text-left">
          <span className={cn('line-clamp-3 text-[15px] font-medium leading-snug', done && 'line-through')}>{task.title}</span>
        </button>
      </div>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: biz?.color ?? NO_CAL_COLOR }} />
          <span className="truncate">{biz?.name ?? 'No calendar'}</span>
          {label && <span className={cn('shrink-0', label.late && 'font-semibold text-red-400')}>· {label.text}</span>}
        </span>
        <StatusSelect task={task} />
      </div>
    </div>
  );
}

export function CardGrid({ tasks, onOpen }: { tasks: Task[]; onOpen: (t: Task) => void }) {
  return (
    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
      {tasks.map((t) => (
        <TaskCard key={t.id} task={t} onOpen={onOpen} />
      ))}
    </div>
  );
}
