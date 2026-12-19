'use client';

import { useEffect, useRef } from 'react';
import { useStore } from '@/lib/store';
import { getTodayDateString } from '@/lib/utils';
import { readPrefs } from '@/lib/notify/prefs';
import { showSystemNotification } from '@/lib/notify/show';
import { useTopThree } from '@/lib/hooks/useTopThree';
import { useTodayRows } from '@/lib/hooks/useTodayRows';
import { useApprovalsCount } from '@/lib/for-claude/useApprovals';
import { useTrackerBadge } from '@/lib/tracker/useTracker';
import { isInbox, isOverdue, topLevel } from '@/lib/work';
import { isRepeating, isDueOn } from '@/lib/repeat';

const SENT_KEY = 'ceo_notify_sent';
const sent = (): Record<string, string | number> => {
  try { return JSON.parse(localStorage.getItem(SENT_KEY) || '{}'); } catch { return {}; }
};
const mark = (k: string, v: string | number = 1) => {
  const s = sent();
  s[k] = v;
  // keep it small: drop keys from earlier days
  const keep = Object.fromEntries(Object.entries(s).slice(-60));
  try { localStorage.setItem(SENT_KEY, JSON.stringify(keep)); } catch {}
};

const toMin = (hhmm: string, fallback: number) => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm || '');
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback;
};

/**
 * Sends the reminders you switched on in Settings → Notifications, while the app (or the installed app) is open
 * or in the background. It checks every 30 seconds and on coming back to the screen. Each reminder goes once a day.
 */
export function NotificationRunner() {
  const { tasks, settings, isLoaded } = useStore();
  const { tops, others } = useTopThree();
  const { rows } = useTodayRows();
  const approvals = useApprovalsCount();
  const trackerRed = useTrackerBadge();
  const live = useRef({ tasks, settings, tops, others, rows, approvals, trackerRed });
  live.current = { tasks, settings, tops, others, rows, approvals, trackerRed };

  useEffect(() => {
    if (!isLoaded) return;
    const tick = () => {
      const p = readPrefs();
      if (!p.enabled || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const { tasks, settings, tops, others, rows, approvals, trackerRed } = live.current;
      const tz = settings.timezone || 'Asia/Kolkata';
      const today = getTodayDateString(tz);
      const [h, m] = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: tz }).format(new Date()).split(':').map(Number);
      const now = h * 60 + m;
      const s = sent();
      const once = (key: string, fn: () => void) => {
        if (s[`${key}:${today}`]) return;
        mark(`${key}:${today}`);
        fn();
      };

      // Morning: your Top 3 (only within 3 hours of the set time, so opening the app at 3 PM doesn't say "good morning")
      const morningAt = toMin(settings.morningNotificationTime, 450);
      if (p.morning && now >= morningAt && now < morningAt + 180) {
        once('morning', () => {
          const names = tops.map((t) => t.title);
          const body = names.length
            ? `${names.map((n, i) => `${i + 1}. ${n}`).join('  ')}${others.length ? `  (+${others.length} more)` : ''}`
            : others.length ? `${others.length} task${others.length === 1 ? '' : 's'} today. Pick your Top 3.` : 'Nothing planned yet. Add your first task.';
          showSystemNotification('Good morning — your Top 3', body, { tag: 'morning', url: '/' });
        });
      }

      // Habits: 8 PM, repeating tasks still open today
      if (p.habits && now >= 20 * 60 && now < 23 * 60) {
        const open = tasks.filter(isRepeating).filter((t) => isDueOn(t.repeat!, today) && !t.repeatDone?.includes(today));
        if (open.length) once('habits', () => showSystemNotification(`${open.length} habit${open.length === 1 ? '' : 's'} left today`, open.slice(0, 3).map((t) => t.title).join(', '), { tag: 'habits', url: '/tracker?tab=habits' }));
      }

      // Nightly Review: 9 PM
      if (p.review && now >= 21 * 60 && now < 24 * 60) {
        const list = topLevel(tasks);
        const od = list.filter(isOverdue).length;
        const inbox = list.filter(isInbox).length;
        once('review', () => showSystemNotification('Nightly Review', `${od} overdue · ${inbox} in Inbox. Plan tomorrow's Top 3 (about 10 min).`, { tag: 'review', url: '/' }));
      }

      // Approvals: when today's count goes above the most we've already told you about today
      // (the count starts at 0 until the sheet loads, so it is never lowered: no repeats after a reload)
      if (p.approvals) {
        const most = Number(s[`approvals:${today}`] ?? 0);
        if (approvals > most) {
          mark(`approvals:${today}`, approvals);
          showSystemNotification(`${approvals} thing${approvals === 1 ? '' : 's'} need your approval`, 'Open With Claude to approve, reject or ask for changes.', { tag: 'approvals', url: '/claude' });
        }
      }

      // Trackers: more red / FIX than the most we've already told you about today
      if (p.tracker) {
        const most = Number(s[`tracker:${today}`] ?? 0);
        if (trackerRed > most) {
          mark(`tracker:${today}`, trackerRed);
          showSystemNotification(`${trackerRed} red in your trackers`, 'Open Tracker to see what needs fixing.', { tag: 'tracker', url: '/tracker' });
        }
      }
    };
    tick();
    const id = setInterval(tick, 30_000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('ceo-notify-prefs', tick); // switched on / changed in Settings: check right away
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('ceo-notify-prefs', tick); };
    // approvals / trackerRed: re-check as soon as a new count arrives
  }, [isLoaded, approvals, trackerRed]);

  return null;
}
