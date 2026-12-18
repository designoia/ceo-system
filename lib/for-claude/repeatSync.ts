import { Task } from '@/lib/types';
import { isDueOn } from '@/lib/repeat';

export const SEND_TZ = 'Asia/Kolkata';
export const SEND_HOUR = 7;
export const SEND_MINUTE = 30;

/** Date (YYYY-MM-DD) and minutes-since-midnight in IST. */
export function istNow(now = new Date()) {
  const date = now.toLocaleDateString('en-CA', { timeZone: SEND_TZ });
  const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: SEND_TZ }).format(now).split(':').map(Number);
  return { date, minutes: h * 60 + m };
}

/** The exact text of the sheet row: task name plus the date. Used to dedupe and to match "Done" back. */
export const rowTaskName = (title: string, date: string) => `${title} — ${date}`;
const ROW_RE = /^(.*) — (\d{4}-\d{2}-\d{2})$/;

/** Repeating tasks that should have a sheet row today but don't yet (after 7:30 AM IST, due today, not sent). */
export function dueForSheet(tasks: Task[], now = new Date()): { task: Task; date: string }[] {
  const { date, minutes } = istNow(now);
  if (minutes < SEND_HOUR * 60 + SEND_MINUTE) return [];
  return tasks
    .filter((t) => !t.isDeleted && t.repeat?.claude && !t.repeat.paused && isDueOn(t.repeat, date) && !t.repeat.sentDates?.includes(date))
    .map((task) => ({ task, date }));
}

/** Rows Claude marked Done → { taskId, date } days to turn green. */
export function doneDays(tasks: Task[], rows: { task: string; status: string }[]): { id: string; date: string }[] {
  const out: { id: string; date: string }[] = [];
  for (const r of rows) {
    if (r.status.trim().toLowerCase() !== 'done') continue;
    const m = ROW_RE.exec(r.task.trim());
    if (!m) continue;
    const t = tasks.find((x) => !x.isDeleted && x.repeat?.claude && x.title === m[1]);
    if (t && !t.repeatDone?.includes(m[2])) out.push({ id: t.id, date: m[2] });
  }
  return out;
}
