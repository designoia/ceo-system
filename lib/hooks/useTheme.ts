'use client';

import { useCallback, useEffect, useState } from 'react';
import { THEME_KEY, ThemeChoice, applyTheme } from '@/lib/theme';

const EVT = 'ceo-theme';

/** Light / Dark / System, saved on this device. "System" follows the phone or computer live. */
export function useTheme(): [ThemeChoice, (c: ThemeChoice) => void] {
  const [choice, setChoice] = useState<ThemeChoice>('dark');

  useEffect(() => {
    const read = () => {
      const v = localStorage.getItem(THEME_KEY);
      setChoice(v === 'light' || v === 'system' ? v : 'dark');
    };
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);

  useEffect(() => {
    if (choice !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme('system');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [choice]);

  const set = useCallback((c: ThemeChoice) => {
    setChoice(c);
    try { localStorage.setItem(THEME_KEY, c); } catch {}
    applyTheme(c);
    window.dispatchEvent(new Event(EVT));
  }, []);

  return [choice, set];
}
