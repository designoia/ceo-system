'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Bot, RefreshCw } from 'lucide-react';
import { PageTransition } from '@/components/motion/PageTransition';

interface Row {
  row: number;
  dateAdded: string;
  task: string;
  whichClaude: string;
  status: string;
  approvalNeeded: string;
  whatToApprove: string;
  decision: string;
  whatsLeft: string;
}

function Group({ title, rows, empty }: { title: string; rows: Row[]; empty: string }) {
  return (
    <section className="surface-1 rounded-xl border border-border">
      <h2 className="border-b border-border px-4 py-3 text-[13px] font-bold uppercase tracking-wide text-muted-foreground">
        {title} <span className="font-mono normal-case">({rows.length})</span>
      </h2>
      {rows.length === 0 ? (
        <p className="px-4 py-5 text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.map((r) => (
            <li key={r.row} className="px-4 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-medium leading-snug">{r.task}</span>
                <span className="shrink-0 text-[11px] text-muted-foreground">{r.whichClaude}</span>
              </div>
              <div className="mt-0.5 flex flex-wrap gap-x-3 text-[12px] text-muted-foreground">
                {r.status && <span>{r.status}</span>}
                {r.dateAdded && <span>added {r.dateAdded}</span>}
                {r.decision && <span>your decision: {r.decision}</span>}
              </div>
              {r.whatsLeft && <p className="mt-1 text-[13px] text-muted-foreground">Left: {r.whatsLeft}</p>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Everything handed to Claude, read live from the "For Claude" tab of the Google Sheet. */
export default function WithClaudePage() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState('');
  const [reconnect, setReconnect] = useState(false);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/for-claude', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error || 'Could not load the sheet');
        setReconnect(!!json.needsReconnect);
        setRows(null);
      } else {
        setRows(json.all ?? []);
        setError('');
        setReconnect(false);
      }
    } catch {
      setError('Could not load the sheet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const done = (r: Row) => r.status.toLowerCase() === 'done';
  const waiting = rows?.filter((r) => r.approvalNeeded.toLowerCase() === 'yes' && !r.decision && !done(r)) ?? [];
  const inProgress = rows?.filter((r) => !done(r) && !waiting.includes(r)) ?? [];
  const finished = rows?.filter(done) ?? [];

  return (
    <PageTransition className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">With Claude</h1>
          <p className="text-sm text-muted-foreground">Tasks you gave to Claude (from the “For Claude” sheet).</p>
        </div>
        <button onClick={load} disabled={loading} aria-label="Refresh" className="flex h-11 w-11 items-center justify-center rounded-full bg-secondary">
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {error && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-border surface-1 p-3.5 text-[13px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Bot className="h-4 w-4" />
            {error}
          </span>
          {reconnect && (
            <a href="/api/integrations/google/connect?returnTo=/settings" className="shrink-0 font-semibold text-primary underline">
              Reconnect Google
            </a>
          )}
        </div>
      )}

      {rows && (
        <>
          <Group title="Needs your approval" rows={waiting} empty="Nothing waiting for you. Approve or reject these on Home." />
          <Group title="With Claude" rows={inProgress} empty="Nothing in progress. Use “Give to Claude” on a task." />
          <Group title="Done" rows={finished} empty="Nothing finished yet." />
        </>
      )}
    </PageTransition>
  );
}
