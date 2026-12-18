'use client';

import React from 'react';
import Link from 'next/link';
import { CloudOff } from 'lucide-react';
import { useSync } from '@/lib/sync/SyncProvider';

/**
 * Tasks only follow you between phone and laptop when you're signed in.
 * If you aren't (or sync isn't set up on this site), say so plainly.
 */
export function SyncBanner() {
  const sync = useSync();
  if (sync.status === 'loading') return null;

  let text: string | null = null;
  if (sync.status === 'signed-out') text = 'Sign in to sync across devices';
  else if (sync.status === 'off') text = 'Sync isn’t set up on this site — tasks stay on this device only';
  if (!text) return null;

  return (
    <Link
      href="/settings"
      data-testid="sync-banner"
      className="flex min-h-[44px] items-center justify-center gap-2 border-b border-amber-500/30 bg-amber-500/10 px-4 text-center text-[13px] font-semibold text-amber-500"
    >
      <CloudOff className="h-4 w-4 shrink-0" />
      <span>{text}</span>
      <span className="underline">Open Settings</span>
    </Link>
  );
}
