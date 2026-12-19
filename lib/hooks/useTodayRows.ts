'use client';

import { useStore } from '@/lib/store';
import { Task } from '@/lib/types';
import { topLevel } from '@/lib/work';
import { useToday } from './useToday';
import { isDueOn, isRepeating, viewForDay } from '@/lib/repeat';

const ORDER: Record<string, number> = { TODAY: 1, BLOCKED: 2, DONE: 3 };

/** What belongs on "today": today's tasks, pending ones, and what was finished today. Overdue tasks are handled in the Nightly Review. */
export function useTodayRows() {
  const { tasks, settings } = useStore();
  const today = useToday();
  const tz = settings.timezone || 'Asia/Kolkata';

  const doneToday = (t: Task) => !!t.completedAt && new Date(t.completedAt).toLocaleDateString('en-CA', { timeZone: tz }) === today;

  const habits = tasks.filter(isRepeating).filter((t) => isDueOn(t.repeat!, today)).map((t) => viewForDay(t, today));
  const rows = [...topLevel(tasks).filter((t) => !t.repeat), ...habits]
    .filter(
      (t) =>
        t.status === 'TODAY' ||
        (t.status === 'BLOCKED' && !t.givenToClaude && (t.scheduledDate ?? today) <= today) ||
        (t.status === 'DONE' && doneToday(t))
    )
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || (a.scheduledDate ?? '').localeCompare(b.scheduledDate ?? ''));

  const done = rows.filter((t) => t.status === 'DONE').length;
  const pending = rows.filter((t) => t.status === 'BLOCKED').length;
  return { rows, today, done, pending, todo: rows.length - done - pending };
}
