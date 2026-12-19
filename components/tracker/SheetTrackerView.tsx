'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';
import { SheetTracker, colorOf, openSheetUrl } from '@/lib/tracker/config';
import { summarize, todayColumn, useTracker } from '@/lib/tracker/useTracker';
import { useToday } from '@/lib/hooks/useToday';
import { ColorGrid, CellColor, GridRow } from './ColorGrid';
import { format, parseISO } from 'date-fns';

const RANK: Record<string, number> = { red: 0, yellow: 1 };

export function Counts({ counts, labels }: { counts: { green: number; yellow: number; red: number }; labels?: boolean }) {
  const chip = (n: number, cls: string, label: string) => (
    <span className={cn('flex min-h-[36px] items-center gap-2 rounded-full border px-3.5 text-[13px] font-semibold', cls)}>
      <span className="font-mono text-base">{n}</span>
      {labels !== false && <span>{label}</span>}
    </span>
  );
  return (
    <div className="flex flex-wrap gap-2" data-testid="tracker-counts">
      {chip(counts.green, 'border-emerald-500/30 text-emerald-500', 'green')}
      {chip(counts.yellow, 'border-amber-400/40 text-amber-500', 'yellow')}
      {chip(counts.red, 'border-red-500/40 text-red-500', 'red')}
    </div>
  );
}

/** A tracker read from a Google Sheet: last 14 days, problems first, optional "only problems". */
export function SheetTrackerView({ tracker }: { tracker: SheetTracker }) {
  const today = useToday();
  const { loading, error, reconnect, grid, refresh } = useTracker(tracker.id);
  const [onlyProblems, setOnlyProblems] = useState(false);

  const view = useMemo(() => {
    if (!grid) return null;
    const dates = grid.dates.filter((d) => d <= today).slice(-14);
    const { date: latest, isToday } = todayColumn(grid.dates, today);
    const colorToday = (r: (typeof grid.rows)[number]) => (latest ? colorOf(tracker, r.cells[latest]) : 'none');
    const isProblem = (r: (typeof grid.rows)[number]) => tracker.problemColors.includes(colorToday(r) as never);
    let rows = grid.rows.map((r, i) => ({ r, i }));
    rows.sort((a, b) => (RANK[colorToday(a.r)] ?? 2) - (RANK[colorToday(b.r)] ?? 2) || a.i - b.i);
    if (onlyProblems) rows = rows.filter(({ r }) => isProblem(r));
    const gridRows: GridRow[] = rows.map(({ r }) => ({
      key: r.name,
      name: r.name,
      cells: dates.map((d) => colorOf(tracker, r.cells[d]) as CellColor),
    }));
    return { dates, gridRows, summary: summarize(tracker, grid, today), latest, isToday, problems: grid.rows.filter(isProblem).length };
  }, [grid, tracker, today, onlyProblems]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {view ? <Counts counts={view.summary.counts} /> : <div />}
        <div className="flex items-center gap-2">
          <button onClick={() => refresh()} aria-label="Refresh" className="flex h-10 w-10 items-center justify-center rounded-full border border-border text-muted-foreground">
            <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
          </button>
          <a href={openSheetUrl(tracker)} target="_blank" rel="noopener noreferrer" className="flex min-h-[40px] items-center gap-1.5 rounded-full border border-border px-4 text-[13px] font-semibold">
            <ExternalLink className="h-4 w-4" /> Open sheet
          </a>
        </div>
      </div>

      {error && !grid && (
        <div className="surface-1 rounded-xl border border-border p-4 text-[13px]" role="alert">
          <p className="text-muted-foreground">{error}</p>
          {reconnect && <a href="/api/integrations/google/connect?returnTo=/tracker" className="mt-2 inline-block min-h-[40px] font-semibold text-primary underline">Reconnect Google</a>}
        </div>
      )}
      {loading && !grid && !error && <p className="py-8 text-center text-sm text-muted-foreground">Loading…</p>}

      {view && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
            <span>
              {view.latest ? (view.isToday ? 'Today' : `Latest column: ${format(parseISO(view.latest), 'd MMM')} (today isn’t in the sheet yet)`) : 'No dated columns found'}
            </span>
            <label className="flex min-h-[40px] cursor-pointer items-center gap-2 font-semibold text-foreground">
              <input type="checkbox" checked={onlyProblems} onChange={(e) => setOnlyProblems(e.target.checked)} className="h-5 w-5 accent-red-500" />
              Only problems <span className="font-mono text-muted-foreground">({view.problems})</span>
            </label>
          </div>
          {view.gridRows.length === 0 ? (
            <p className="surface-1 rounded-xl border border-border px-4 py-8 text-center text-sm text-muted-foreground">
              {onlyProblems ? 'No problems 🎉' : 'Nothing found in this tab. Check the tab name and that dates run across the top row.'}
            </p>
          ) : (
            <ColorGrid dates={view.dates} rows={view.gridRows} today={today} />
          )}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
            {(['green', 'yellow', 'red', 'grey'] as const).map((c) =>
              tracker.legend[c] ? (
                <span key={c} className="flex items-center gap-1.5">
                  <span className={cn('h-3 w-3 rounded-[3px]', c === 'green' && 'bg-emerald-500', c === 'yellow' && 'bg-amber-400', c === 'red' && 'bg-red-500', c === 'grey' && 'bg-muted-foreground/30')} />
                  {tracker.legend[c]}
                </span>
              ) : null
            )}
          </div>
        </>
      )}
    </div>
  );
}
