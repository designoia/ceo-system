'use client';

import { useStore } from '@/lib/store';
import { isInbox, topLevel } from '@/lib/work';

export function useInboxCount() {
  const { tasks } = useStore();
  return topLevel(tasks).filter(isInbox).length;
}
