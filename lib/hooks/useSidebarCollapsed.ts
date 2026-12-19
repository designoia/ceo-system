'use client';

import { useCallback, useEffect, useState } from 'react';

const KEY = 'ceo_sidebar_collapsed';
const EVT = 'ceo-sidebar';

/** Desktop sidebar: expanded (icons + labels) or collapsed (icons). Remembered on this device. */
export function useSidebarCollapsed(): [boolean, () => void] {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => {
    const read = () => setCollapsed(localStorage.getItem(KEY) === '1');
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const toggle = useCallback(() => {
    const next = localStorage.getItem(KEY) !== '1';
    try { localStorage.setItem(KEY, next ? '1' : '0'); } catch {}
    setCollapsed(next);
    window.dispatchEvent(new Event(EVT));
  }, []);
  return [collapsed, toggle];
}
