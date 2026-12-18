'use client';

import React from 'react';
import { BarChart3, ShieldCheck } from 'lucide-react';
import { useStore } from '@/lib/store';
import { formatMinutes } from '@/lib/utils';

export function ScheduleAnalyticsCard() {
  const { scheduleWeeklyAnalytics: a } = useStore();
  const hasData = a.totalPlannedMinutes > 0 || a.totalActualMinutes > 0;

  if (!hasData) {
    return (
      <div className="rounded-3xl border border-dashed border-border bg-card/40 p-6 text-center">
        <BarChart3 className="mx-auto h-6 w-6 text-muted-foreground" />
        <h3 className="mt-2 text-sm font-bold text-foreground">No planned-vs-actual data yet</h3>
        <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
          Once you plan time blocks and complete them, your real numbers will show up here.
        </p>
      </div>
    );
  }

  const total = Math.max(1, a.businessActualMinutes + a.schoolTuitionActualMinutes + a.restBufferMinutes);
  const pct = (n: number) => `${Math.round((n / total) * 100)}%`;

  return (
    <div className="rounded-3xl border border-border bg-card/60 p-5 sm:p-6 space-y-5 shadow-sm backdrop-blur-md">
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-foreground">Planned vs Actual (7-day rolling)</h3>
          <p className="text-[11px] text-muted-foreground">Based on the time blocks you completed.</p>
        </div>
        <span className="ml-auto rounded-full bg-primary/10 border border-primary/20 px-3 py-1 text-xs font-bold font-mono text-primary flex items-center gap-1.5">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>{a.planningAccuracyPercent}% Planning Accuracy</span>
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-2xl border border-border bg-background/50 p-3.5 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Planned Work</span>
          <div className="text-lg font-extrabold font-mono text-foreground">{formatMinutes(a.totalPlannedMinutes)}</div>
        </div>
        <div className="rounded-2xl border border-border bg-background/50 p-3.5 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Total Actual Executed</span>
          <div className="text-lg font-extrabold font-mono text-foreground">{formatMinutes(a.totalActualMinutes)}</div>
        </div>
        <div className="rounded-2xl border border-border bg-background/50 p-3.5 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Must-Wins Executed</span>
          <div className="text-lg font-extrabold font-mono text-amber-400">{a.completedMustWinsCount}</div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="h-3 w-full rounded-full bg-muted/60 overflow-hidden flex">
          <div style={{ width: pct(a.businessActualMinutes) }} className="h-full bg-primary" />
          <div style={{ width: pct(a.schoolTuitionActualMinutes) }} className="h-full bg-blue-500" />
          <div style={{ width: pct(a.restBufferMinutes) }} className="h-full bg-amber-500" />
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground font-medium">
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-primary" />Business / Projects ({formatMinutes(a.businessActualMinutes)})</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-blue-500" />School &amp; Tuitions ({formatMinutes(a.schoolTuitionActualMinutes)})</span>
          <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-amber-500" />Rest &amp; Buffer ({formatMinutes(a.restBufferMinutes)})</span>
        </div>
      </div>
    </div>
  );
}
