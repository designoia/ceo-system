'use client';

import { useCallback, useEffect, useState } from 'react';

export type LayoutMode = 'list' | 'boxes';
const KEY = 'ceo_layout_mode';
const EVT = 'ceo-layout-mode';

/** List (the original design) or Boxes (cards). Saved on this device and shared by every page. */
export function useLayoutMode(): [LayoutMode, (m: LayoutMode) => void] {
  const [mode, setMode] = useState<LayoutMode>('list');

  useEffect(() => {
    const read = () => {
      try {
        setMode(localStorage.getItem(KEY) === 'boxes' ? 'boxes' : 'list');
      } catch {}
    };
    read();
    window.addEventListener(EVT, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(EVT, read);
      window.removeEventListener('storage', read);
    };
  }, []);

  const set = useCallback((m: LayoutMode) => {
    setMode(m);
    try {
      localStorage.setItem(KEY, m);
    } catch {}
    window.dispatchEvent(new Event(EVT));
  }, []);

  return [mode, set];
}
