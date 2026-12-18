'use client';

import { useEffect, useState } from 'react';
import { useStore } from '@/lib/store';

/** True before 12 noon in the user's timezone. Re-checks every minute. */
export function useIsMorning() {
  const { settings } = useStore();
  const tz = settings.timezone || 'Asia/Kolkata';
  const calc = () => {
    const h = Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: tz }).format(new Date()));
    return h < 12;
  };
  const [morning, setMorning] = useState(calc);
  useEffect(() => {
    setMorning(calc());
    const id = setInterval(() => setMorning(calc()), 60_000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tz]);
  return morning;
}
