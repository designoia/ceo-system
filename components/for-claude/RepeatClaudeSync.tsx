'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';
import { dueForSheet, doneDays, rowTaskName } from '@/lib/for-claude/repeatSync';

/**
 * Repeating tasks given to Claude: after 7:30 AM IST, adds one row for each task due today
 * (never a second row for the same task + date), and turns a day green when Claude marks its row Done.
 * Runs on app open, when the app comes back to the screen, and every 5 minutes.
 */
export function RepeatClaudeSync() {
  const { tasks, updateTask, isLoaded } = useStore();
  const tasksRef = useRef(tasks);
  tasksRef.current = tasks;
  const busy = useRef(false);

  useEffect(() => {
    if (!isLoaded) return;
    const run = async () => {
      if (busy.current || !tasksRef.current.some((t) => t.repeat?.claude)) return;
      busy.current = true;
      try {
        for (const { task, date } of dueForSheet(tasksRef.current)) {
          const res = await fetch('/api/for-claude', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ task: rowTaskName(task.title, date), claude: task.repeat!.claude, date, unique: true }),
          });
          if (!res.ok) return; // not connected / no access: try again next time, nothing is marked sent
          const cur = tasksRef.current.find((t) => t.id === task.id);
          if (cur?.repeat) updateTask(task.id, { repeat: { ...cur.repeat, sentDates: [...(cur.repeat.sentDates ?? []), date].slice(-60) } });
        }
        const res = await fetch('/api/for-claude', { cache: 'no-store' });
        if (!res.ok) return;
        const { all } = await res.json();
        for (const d of doneDays(tasksRef.current, all ?? [])) {
          const cur = tasksRef.current.find((t) => t.id === d.id);
          if (cur) updateTask(d.id, { repeatDone: Array.from(new Set([...(cur.repeatDone ?? []), d.date])).sort() });
        }
      } catch {
        /* offline: next tick */
      } finally {
        busy.current = false;
      }
    };
    run();
    const id = setInterval(run, 5 * 60_000);
    const onVis = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [isLoaded, updateTask]);

  return null;
}
