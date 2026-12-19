'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { refreshApprovals } from '@/lib/for-claude/useApprovals';
import { Bot, ListTodo, ShieldQuestion, RefreshCw } from 'lucide-react';

interface Row {
  row: number;
  task: string;
  whichClaude: string;
  status: string;
  whatToApprove: string;
  whatsLeft: string;
}

const DECISIONS = ['Approve', 'Reject', 'Change needed'] as const;

function Card({ icon: Icon, title, count, tone, children }: { icon: React.ComponentType<{ className?: string }>; title: string; count: number; tone: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border surface-1 p-3.5">
      <div className={`mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide ${tone}`}>
        <Icon className="h-3.5 w-3.5" />
        <span>{title}</span>
        <span className="font-mono normal-case">({count})</span>
      </div>
      {children}
    </div>
  );
}

/** Home screen: "Needs your approval" and "Left to do", read from the For Claude sheet tab on open. */
export function ForClaudeSections() {
  const [data, setData] = useState<{ needsApproval: Row[]; leftToDo: Row[] } | null>(null);
  const [error, setError] = useState('');
  const [reconnect, setReconnect] = useState(false);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/for-claude', { cache: 'no-store' });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setData(null);
        setReconnect(!!json.needsReconnect);
        setError(json.error || 'Could not load the sheet');
      } else {
        setData(json);
        setError('');
        setReconnect(false);
      }
    } catch {
      setError('Could not load the sheet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const decide = async (row: number, decision: string) => {
    setBusy(row);
    // Optimistic: it leaves "Needs your approval" immediately.
    setData((d) => (d ? { ...d, needsApproval: d.needsApproval.filter((r) => r.row !== row) } : d));
    try {
      const res = await fetch('/api/for-claude/decision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ row, decision }),
      });
      if (!res.ok) throw new Error();
      refreshApprovals(true);
    } catch {
      setError('Could not save your decision — try again');
      await load();
    } finally {
      setBusy(null);
    }
  };

  if (error && !data) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg border border-border surface-1 p-3.5 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><Bot className="h-3.5 w-3.5" />{error}</span>
        {reconnect ? (
          <a href="/api/integrations/google/connect?returnTo=/settings" className="shrink-0 font-semibold text-primary underline">Reconnect Google</a>
        ) : (
          <button onClick={load} className="shrink-0 font-semibold text-primary">Retry</button>
        )}
      </div>
    );
  }
  if (!data) return loading ? <div className="px-1 text-[12px] text-muted-foreground">Loading Claude’s sheet…</div> : null;

  return (
    <div className="space-y-3">
      {error && <p className="text-[12px] text-red-500">{error}</p>}
      {data.needsApproval.length > 0 && (
        <Card icon={ShieldQuestion} title="Needs your approval" count={data.needsApproval.length} tone="text-amber-500">
          <div className="divide-y divide-border/50">
            {data.needsApproval.map((r) => (
              <div key={r.row} className="space-y-2 py-2.5 first:pt-0 last:pb-0">
                <div>
                  <div className="text-[13px] font-medium text-foreground">{r.task}</div>
                  {r.whichClaude && <div className="text-[10px] text-muted-foreground">{r.whichClaude}</div>}
                </div>
                <div className="text-[13px] text-foreground/90">{r.whatToApprove || 'Approval needed'}</div>
                <div className="flex flex-wrap gap-2">
                  {DECISIONS.map((d) => (
                    <button
                      key={d}
                      disabled={busy === r.row}
                      onClick={() => decide(r.row, d)}
                      className={`min-h-[40px] rounded-full border px-4 text-[13px] font-semibold disabled:opacity-50 ${d === 'Approve' ? 'border-emerald-500/40 text-emerald-500' : d === 'Reject' ? 'border-red-500/40 text-red-500' : 'border-border text-foreground'}`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}
      {data.leftToDo.length > 0 && (
        <Card icon={ListTodo} title="Left to do" count={data.leftToDo.length} tone="text-muted-foreground">
          <div className="space-y-2">
            {data.leftToDo.map((r) => (
              <div key={r.row}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] text-foreground">{r.task}</span>
                  <span className="shrink-0 text-[10px] text-muted-foreground">{r.whichClaude}{r.status ? ` · ${r.status}` : ''}</span>
                </div>
                {r.whatsLeft && <div className="text-[12px] text-muted-foreground">{r.whatsLeft}</div>}
              </div>
            ))}
          </div>
        </Card>
      )}
      <button onClick={load} disabled={loading} className="flex items-center gap-1 px-1 text-[11px] text-muted-foreground">
        <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin' : ''}`} /> Refresh
      </button>
    </div>
  );
}
