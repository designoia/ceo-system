'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Inbox, Moon } from 'lucide-react';
import { getGreeting, getFormattedDate } from '@/lib/utils';
import { CommandCenter } from '@/components/dashboard/CommandCenter';
import { MobileCeoHome } from '@/components/dashboard/MobileCeoHome';
import { TaskSheet } from '@/components/work/TaskSheet';
import { MorningFocus } from '@/components/work/MorningFocus';
import { ForClaudeSections } from '@/components/for-claude/ForClaudeSections';
import { OverdueReviewModal } from '@/components/dashboard/OverdueReviewModal';
import { MustWinCarryForwardModal } from '@/components/dashboard/MustWinCarryForwardModal';
import { TodayIsDifferentModal } from '@/components/dashboard/TodayIsDifferentModal';
import { QuickTimeAdjustModal } from '@/components/dashboard/QuickTimeAdjustModal';
import { LayoutToggle } from '@/components/work/LayoutToggle';
import { TodayBoxes } from '@/components/work/TodayBoxes';
import { useLayoutMode } from '@/lib/hooks/useLayoutMode';
import { PageTransition } from '@/components/motion/PageTransition';
import { useStore } from '@/lib/store';
import { useIsMorning } from '@/lib/hooks/useIsMorning';
import { Task } from '@/lib/types';
import { isInbox, isOverdue, topLevel } from '@/lib/work';

export default function HomePage() {
  const { settings, tasks, setScheduleReviewOpen } = useStore();
  const [openTask, setOpenTask] = useState<Task | null>(null);
  const morning = useIsMorning();
  const [layout] = useLayoutMode();

  const list = topLevel(tasks);
  const inboxCount = list.filter(isInbox).length;
  const overdueCount = list.filter(isOverdue).length;

  return (
    <PageTransition className="space-y-5">
      {/* Date & Greeting Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
            {getGreeting(settings.timezone || 'Asia/Kolkata')}
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            {getFormattedDate(settings.timezone || 'Asia/Kolkata')}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
        <LayoutToggle />
        <button
          onClick={() => setScheduleReviewOpen(true)}
          className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg border border-border px-3.5 text-[13px] font-semibold text-foreground hover:bg-secondary transition-colors"
        >
          <Moon className="h-4 w-4" />
          <span>Nightly Review</span>
        </button>
        </div>
      </div>

      {/* Inbox + overdue counts */}
      <div className="flex flex-wrap items-center gap-2" data-testid="home-counts">
        <Link
          href="/tasks?section=inbox"
          className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] font-semibold"
        >
          <Inbox className="h-3.5 w-3.5 text-muted-foreground" />
          Inbox <span className="font-mono">{inboxCount}</span>
        </Link>
        {overdueCount > 0 && (
          <button
            onClick={() => setScheduleReviewOpen(true)}
            className="flex min-h-[40px] items-center rounded-full border border-red-500/30 px-3.5 text-[13px] font-semibold text-red-400"
          >
            {overdueCount} overdue
          </button>
        )}
      </div>

      {morning ? (
        <MorningFocus onOpenTask={(t) => setOpenTask(t)} showAll boxes={layout === 'boxes'} />
      ) : layout === 'boxes' ? (
        <TodayBoxes onOpenTask={(t) => setOpenTask(t)} />
      ) : (
        <>
          <div className="hidden md:block">
            <CommandCenter onOpenTask={(t) => setOpenTask(t)} />
          </div>
          <div className="md:hidden">
            <MobileCeoHome onOpenTask={(t) => setOpenTask(t)} />
          </div>
        </>
      )}

      <ForClaudeSections />

      <TaskSheet taskId={openTask?.id ?? null} onClose={() => setOpenTask(null)} />

      <TodayIsDifferentModal />
      <QuickTimeAdjustModal />
      <OverdueReviewModal />
      <MustWinCarryForwardModal />
    </PageTransition>
  );
}
