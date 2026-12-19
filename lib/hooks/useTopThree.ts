'use client';

import { Task } from '@/lib/types';
import { MAX_TOP } from '@/lib/work';
import { useTodayRows } from './useTodayRows';

const PRIORITY: Record<string, number> = { P1: 0, P2: 1, P3: 2 };

/**
 * The morning view: the Top tasks picked in last night's review (max 3), and how many other
 * tasks are on today. If nothing was picked, falls back to the 3 highest-priority tasks.
 */
export function useTopThree() {
  const { rows, today } = useTodayRows();
  const open = rows.filter((t) => t.status === 'TODAY');
  const picked = rows
    .filter((t) => t.isTop && (t.status === 'TODAY' || t.status === 'DONE'))
    .sort((a, b) => (a.topOrder ?? 99) - (b.topOrder ?? 99))
    .slice(0, MAX_TOP);
  let tops: Task[] = picked;
  let fromFallback = false;
  if (picked.length === 0) {
    tops = [...open].sort((a, b) => (PRIORITY[a.priority] ?? 1) - (PRIORITY[b.priority] ?? 1)).slice(0, MAX_TOP);
    fromFallback = tops.length > 0;
  }
  const topIds = new Set(tops.map((t) => t.id));
  const others = open.filter((t) => !topIds.has(t.id));
  return { today, tops, others, fromFallback };
}
