'use client';

import React, { useState } from 'react';
import { Bot, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const CLAUDES = ['Designoia', 'CEO OS', 'COL'] as const;

/** "Give to Claude": asks which Claude, then adds a row to the "For Claude" Google Sheet tab. */
export function GiveToClaude({ title, notes }: { title: string; notes?: string }) {
  const [choosing, setChoosing] = useState(false);
  const [state, setState] = useState<'idle' | 'sending' | 'done' | 'error'>('idle');
  const [msg, setMsg] = useState('');
  const [reconnect, setReconnect] = useState(false);

  const send = async (claude: string) => {
    setState('sending');
    setMsg('');
    setReconnect(false);
    try {
      const date = new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD
      const res = await fetch('/api/for-claude', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ task: notes ? `${title}\n${notes}` : title, claude, date }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState('error');
        setReconnect(!!data.needsReconnect);
        setMsg(data.error || 'Could not add to the sheet');
        return;
      }
      setState('done');
      setMsg(`Given to ${claude}`);
      setChoosing(false);
      setTimeout(() => { setState('idle'); setMsg(''); }, 3000);
    } catch {
      setState('error');
      setMsg('Network problem — try again');
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => { setChoosing((v) => !v); setState('idle'); setMsg(''); }}
        className="flex min-h-[44px] items-center gap-2 text-[13px] font-semibold text-primary"
      >
        {state === 'done' ? <Check className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        Give to Claude
      </button>
      {choosing && (
        <div className="mt-1 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-muted-foreground">Which Claude?</span>
          {CLAUDES.map((c) => (
            <button
              key={c}
              type="button"
              disabled={state === 'sending'}
              onClick={() => send(c)}
              className={cn('min-h-[40px] rounded-full border border-border px-4 text-[13px] font-semibold disabled:opacity-50')}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      {msg && <p className={cn('mt-1 text-[12px]', state === 'error' ? 'text-red-500' : 'text-emerald-500')}>{msg}</p>}
      {reconnect && (
        <a href="/api/integrations/google/connect?returnTo=/settings" className="mt-1 inline-flex min-h-[40px] items-center text-[13px] font-semibold text-primary underline">
          Reconnect Google
        </a>
      )}
    </div>
  );
}
