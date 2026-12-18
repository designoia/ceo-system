'use client';

import React, { useEffect, useRef } from 'react';
import { format, parseISO } from 'date-fns';
import { cn } from '@/lib/utils';

export type CellColor = 'green' | 'yellow' | 'red' | 'grey' | 'none' | 'pending';

const BG: Record<CellColor, string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-400',
  red: 'bg-red-500',
  grey: 'bg-muted-foreground/30',
  none: 'border border-dashed border-border',
  pending: 'border-2 border-red-500/70',
};
const WORD: Record<CellColor, string> = { green: 'green', yellow: 'yellow', red: 'red', grey: 'grey', none: 'empty', pending: 'due, not done yet' };

export interface GridRow {
  key: string;
  name: string;
  cells: CellColor[];
  /** Small text on the right (streak, %). */
  meta?: React.ReactNode;
  onCellClick?: (index: number) => void;
  onNameClick?: () => void;
}

/** Rows × days. Newest day on the right. The name column stays put while the days scroll sideways. */
export function ColorGrid({ dates, rows, today }: { dates: string[]; rows: GridRow[]; today: string }) {
  const box = useRef<HTMLDivElement>(null);
  // Newest day is on the right: start scrolled to it.
  useEffect(() => {
    if (box.current) box.current.scrollLeft = box.current.scrollWidth;
  }, [dates.length, rows.length]);
  return (
    <div ref={box} className="surface-1 overflow-x-auto rounded-xl border border-border" data-testid="color-grid">
      <table className="w-full border-separate border-spacing-0 text-left">
        <thead>
          <tr>
            <th className="surface-1 sticky left-0 z-10 min-w-[132px] max-w-[190px] border-b border-border px-3 py-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted-foreground">Item</th>
            {dates.map((d) => (
              <th key={d} className={cn('border-b border-border px-0.5 py-2 text-center text-[10px] font-semibold text-muted-foreground', d === today && 'text-foreground')}>
                <span className="block">{format(parseISO(d), 'd')}</span>
                <span className="block font-normal opacity-70">{format(parseISO(d), 'EEEEE')}</span>
              </th>
            ))}
            <th className="border-b border-border px-3 py-2" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key} data-testid="grid-row">
              <td className="surface-1 sticky left-0 z-10 max-w-[190px] border-b border-border/60 px-3 py-1.5">
                {r.onNameClick ? (
                  <button onClick={r.onNameClick} className="block w-full truncate text-left text-[13px] font-medium">{r.name}</button>
                ) : (
                  <span className="block truncate text-[13px] font-medium" title={r.name}>{r.name}</span>
                )}
              </td>
              {r.cells.map((c, i) => (
                <td key={dates[i]} className="border-b border-border/60 px-0.5 py-1.5 text-center">
                  <button
                    type="button"
                    disabled={!r.onCellClick}
                    onClick={() => r.onCellClick?.(i)}
                    data-color={c}
                    aria-label={`${r.name}, ${format(parseISO(dates[i]), 'd MMM')}: ${WORD[c]}`}
                    title={`${format(parseISO(dates[i]), 'd MMM')}: ${WORD[c]}`}
                    className={cn('mx-auto block h-[22px] w-[22px] rounded-[5px] disabled:cursor-default sm:h-6 sm:w-6', BG[c], dates[i] === today && 'ring-2 ring-primary/60 ring-offset-1 ring-offset-background')}
                  />
                </td>
              ))}
              <td className="whitespace-nowrap border-b border-border/60 px-3 py-1.5 text-right text-[12px] text-muted-foreground">{r.meta}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
