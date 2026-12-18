'use client';

import { useCallback } from 'react';
import { useStore } from '@/lib/store';

/** Tick / untick one day of a repeating task. */
export function useToggleRepeatDay() {
  const { tasks, updateTask } = useStore();
  return useCallback(
    (id: string, date: string) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      const days = new Set(t.repeatDone ?? []);
      if (days.has(date)) days.delete(date);
      else days.add(date);
      updateTask(id, { repeatDone: Array.from(days).sort() });
    },
    [tasks, updateTask]
  );
}
