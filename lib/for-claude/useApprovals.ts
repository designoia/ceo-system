'use client';

import { useEffect, useState } from 'react';

let count = 0;
let loadedAt = 0;
let running: Promise<void> | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

/** Rows in the For Claude sheet with "Approval needed?" = Yes and no decision yet. */
export function refreshApprovals(force = false) {
  if (!force && Date.now() - loadedAt < 60_000) return Promise.resolve();
  if (running) return running;
  running = (async () => {
    try {
      const res = await fetch('/api/for-claude', { cache: 'no-store' });
      loadedAt = Date.now(); // also after a failure, so a signed-out device doesn't retry on every page
      if (res.ok) {
        const json = await res.json();
        count = Array.isArray(json.needsApproval) ? json.needsApproval.length : 0;
        emit();
      }
    } catch { /* offline: keep the last count */ }
    finally { running = null; }
  })();
  return running;
}

export function useApprovalsCount() {
  const [, tick] = useState(0);
  useEffect(() => {
    const l = () => tick((n) => n + 1);
    listeners.add(l);
    refreshApprovals();
    const id = setInterval(() => refreshApprovals(true), 5 * 60_000);
    const onVis = () => document.visibilityState === 'visible' && refreshApprovals();
    document.addEventListener('visibilitychange', onVis);
    return () => { listeners.delete(l); clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return count;
}
