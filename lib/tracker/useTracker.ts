'use client';

import { useCallback, useEffect, useState } from 'react';
import { SheetTracker, TrackerColor, colorOf, sheetTrackers } from './config';
import { ParsedGrid } from './parse';
import { useToday } from '@/lib/hooks/useToday';

export interface TrackerState {
  loading: boolean;
  error: string;
  reconnect: boolean;
  grid: ParsedGrid | null;
  loadedAt: number;
}
const EMPTY: TrackerState = { loading: false, error: '', reconnect: false, grid: null, loadedAt: 0 };

const cache = new Map<string, TrackerState>();
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function loadTracker(id: string, today: string, force = false): Promise<void> {
  const cur = cache.get(id);
  // Errors (e.g. Google not connected) are retried slowly, not on every page.
  const ttl = cur?.error ? 5 * 60_000 : 60_000;
  if (!force && cur && Date.now() - cur.loadedAt < ttl) return Promise.resolve();
  const running = inflight.get(id);
  if (running) return running;
  cache.set(id, { ...(cur ?? EMPTY), loading: true });
  emit();
  const p = (async () => {
    try {
      const res = await fetch(`/api/tracker?id=${id}&today=${today}`, { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      cache.set(id, res.ok
        ? { loading: false, error: '', reconnect: false, grid: json, loadedAt: Date.now() }
        : { loading: false, error: json.error || 'Could not load this sheet', reconnect: !!json.needsReconnect, grid: null, loadedAt: Date.now() });
    } catch {
      cache.set(id, { loading: false, error: 'Could not load this sheet', reconnect: false, grid: cache.get(id)?.grid ?? null, loadedAt: Date.now() });
    } finally {
      inflight.delete(id);
      emit();
    }
  })();
  inflight.set(id, p);
  return p;
}

export function useTracker(id: string) {
  const today = useToday();
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);
  useEffect(() => { loadTracker(id, today); }, [id, today]);
  const refresh = useCallback(() => loadTracker(id, today, true), [id, today]);
  return { ...(cache.get(id) ?? EMPTY), refresh };
}

/** Today's column: the column dated today, or the newest one before it (the sheet may not be filled yet). */
export function todayColumn(dates: string[], today: string): { date: string | null; isToday: boolean } {
  if (dates.includes(today)) return { date: today, isToday: true };
  const earlier = dates.filter((d) => d < today);
  return { date: earlier.length ? earlier[earlier.length - 1] : null, isToday: false };
}

export interface TrackerSummary {
  counts: Record<TrackerColor, number>;
  date: string | null;
  isToday: boolean;
}

export function summarize(t: SheetTracker, grid: ParsedGrid, today: string): TrackerSummary {
  const { date, isToday } = todayColumn(grid.dates, today);
  const counts: Record<TrackerColor, number> = { green: 0, yellow: 0, red: 0, grey: 0 };
  if (date) for (const r of grid.rows) { const c = colorOf(t, r.cells[date]); if (c !== 'none') counts[c]++; }
  return { counts, date, isToday };
}

/** Red / FIX count across the trackers that feed the nav badge. */
export function useTrackerBadge() {
  const today = useToday();
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    const run = () => sheetTrackers().filter((t) => t.badge).forEach((t) => loadTracker(t.id, today));
    run();
    const id = setInterval(run, 10 * 60_000);
    const onVis = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVis);
    return () => { listeners.delete(l); clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [today]);
  let red = 0;
  for (const t of sheetTrackers().filter((x) => x.badge)) {
    const s = cache.get(t.id);
    if (s?.grid) red += summarize(t, s.grid, today).counts.red;
  }
  return red;
}
