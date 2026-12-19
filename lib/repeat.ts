import { addDays, format, getDaysInMonth, parseISO } from 'date-fns';
import { RepeatRule, RepeatType, Task } from './types';

export const REPEAT_LABELS: Record<RepeatType, string> = {
  DAILY: 'Daily',
  WEEKDAYS: 'Weekdays',
  WEEKLY: 'Weekly',
  MONTHLY: 'Monthly',
};
export const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const isRepeating = (t: Task) => !!t.repeat && !t.isDeleted && !t.parentTaskId;

/** Is a repeating task due on this day? A day it was missed simply stays missed. */
export function isDueOn(rule: RepeatRule, date: string): boolean {
  if (rule.paused || date < rule.startDate) return false;
  const d = parseISO(date);
  switch (rule.type) {
    case 'DAILY':
      return true;
    case 'WEEKDAYS':
      return d.getDay() >= 1 && d.getDay() <= 5;
    case 'WEEKLY': {
      const days = rule.days?.length ? rule.days : [parseISO(rule.startDate).getDay()];
      return days.includes(d.getDay());
    }
    case 'MONTHLY': {
      const want = rule.dayOfMonth ?? parseISO(rule.startDate).getDate();
      return d.getDate() === Math.min(want, getDaysInMonth(d));
    }
  }
}

export function describeRepeat(r: RepeatRule): string {
  let base = REPEAT_LABELS[r.type];
  if (r.type === 'WEEKLY') base = `Weekly · ${(r.days?.length ? r.days : [parseISO(r.startDate).getDay()]).slice().sort().map((i) => DOW[i]).join(', ')}`;
  if (r.type === 'MONTHLY') base = `Monthly · day ${r.dayOfMonth ?? parseISO(r.startDate).getDate()}`;
  return r.paused ? `${base} (paused)` : base;
}

/** The last `n` days ending at `today`, oldest first (so the newest is on the right). */
export function lastDays(today: string, n: number): string[] {
  const end = parseISO(today);
  return Array.from({ length: n }, (_, i) => format(addDays(end, i - (n - 1)), 'yyyy-MM-dd'));
}

export type HabitCell = 'done' | 'missed' | 'pending' | 'off';

export function habitCell(t: Task, date: string, today: string): HabitCell {
  if (!t.repeat) return 'off';
  if (t.repeatDone?.includes(date)) return 'done';
  if (!isDueOn(t.repeat, date)) return 'off';
  return date === today ? 'pending' : date < today ? 'missed' : 'off';
}

/** Streak = due days done in a row, ending today (or yesterday if today isn't done yet). % = done / due, last 30 days. */
export function habitStats(t: Task, today: string) {
  const days = lastDays(today, 30);
  let due = 0;
  let done = 0;
  for (const d of days) {
    const c = habitCell(t, d, today);
    if (c === 'done') { due++; done++; }
    else if (c === 'missed') due++;
  }
  // streak: walk back through due days
  let streak = 0;
  const walk = lastDays(today, 120).reverse();
  for (const d of walk) {
    const c = habitCell(t, d, today);
    if (c === 'off') continue;
    if (c === 'pending') continue; // today still open: neither breaks nor adds
    if (c === 'done') streak++;
    else break;
  }
  return { streak, percent: due === 0 ? null : Math.round((done / due) * 100), done, due };
}

/**
 * What a repeating task looks like on a given day's list: one row, TODAY or DONE.
 * It keeps the real id, so opening it edits the repeating task itself.
 */
export function viewForDay(t: Task, today: string): Task {
  const done = !!t.repeatDone?.includes(today);
  return { ...t, status: done ? 'DONE' : 'TODAY', scheduledDate: today };
}
