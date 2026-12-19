'use client';

import { useCallback, useEffect, useState } from 'react';

export interface NotifyPrefs {
  /** Master switch. Turning it on asks the browser for permission. */
  enabled: boolean;
  morning: boolean; // Top 3 at the morning time (Settings → morning notification time)
  approvals: boolean; // new "Needs your approval" rows
  tracker: boolean; // red / FIX in the trackers
  habits: boolean; // 8 PM: repeating tasks still open today
  review: boolean; // 9 PM: Nightly Review
}

export const DEFAULT_PREFS: NotifyPrefs = { enabled: false, morning: true, approvals: true, tracker: true, habits: true, review: true };
const KEY = 'ceo_notify_prefs';
const EVT = 'ceo-notify-prefs';

export function readPrefs(): NotifyPrefs {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
  } catch {
    return DEFAULT_PREFS;
  }
}

/** Notification choices, saved on this device (permission is per device too). */
export function useNotifyPrefs(): [NotifyPrefs, (p: Partial<NotifyPrefs>) => void] {
  const [prefs, setPrefs] = useState<NotifyPrefs>(DEFAULT_PREFS);
  useEffect(() => {
    const read = () => setPrefs(readPrefs());
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const update = useCallback((p: Partial<NotifyPrefs>) => {
    const next = { ...readPrefs(), ...p };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    setPrefs(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [prefs, update];
}
