'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { addDays, format, parseISO } from 'date-fns';
import { ArrowRight, Bot, Check, CheckCircle2, Moon, Star, Trash2, X } from 'lucide-react';
import { cn, calculateDaysOverdue } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { useToday } from '@/lib/hooks/useToday';
import { Task } from '@/lib/types';
import { MAX_TOP, isInbox, isOverdue, topLevel } from '@/lib/work';
import { CLAUDE_NAMES, ClaudeName, giveToClaudeRequest } from '@/lib/for-claude/client';

type Step = 'done' | 'triage' | 'top' | 'finish';

const tomorrowOf = (d: string) => format(addDays(parseISO(d), 1), 'yyyy-MM-dd');

/**
 * Nightly Review (~10 minutes): what you did today → clear the Inbox and overdue tasks one at a
 * time → pick up to 3 Top tasks for tomorrow. (Replaces Day Review + Plan Tomorrow.)
 */
export function NightlyReview() {
  const { isScheduleReviewOpen, setScheduleReviewOpen } = useStore();
  if (!isScheduleReviewOpen) return null;
  return <ReviewBody onClose={() => setScheduleReviewOpen(false)} />;
}

function ReviewBody({ onClose }: { onClose: () => void }) {
  const { tasks, settings, rescheduleTask, softDeleteTask, updateTask } = useStore();
  const today = useToday();
  const tomorrow = tomorrowOf(today);
  const tz = settings.timezone || 'Asia/Kolkata';

  const [step, setStep] = useState<Step>('done');
  // Snapshot the queue once so items leave the list as you decide them, without the list reshuffling.
  const [queue, setQueue] = useState<string[]>(() => {
    const open = topLevel(tasks);
    const inbox = open.filter(isInbox).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const late = open.filter(isOverdue).sort((a, b) => (a.scheduledDate ?? a.dueDate ?? '').localeCompare(b.scheduledDate ?? b.dueDate ?? ''));
    return [...inbox, ...late].map((t) => t.id);
  });
  const [idx, setIdx] = useState(0);
  const [handled, setHandled] = useState(0);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  const doneToday = useMemo(
    () =>
      topLevel(tasks).filter(
        (t) => t.status === 'DONE' && t.completedAt && new Date(t.completedAt).toLocaleDateString('en-CA', { timeZone: tz }) === today
      ),
    [tasks, tz, today]
  );

  const current: Task | undefined = tasks.find((t) => t.id === queue[idx] && !t.isDeleted);
  const advance = () => {
    // Skip anything that vanished meanwhile (e.g. a deletion synced from another device).
    let n = idx + 1;
    while (n < queue.length && !tasks.some((t) => t.id === queue[n] && !t.isDeleted)) n++;
    if (n >= queue.length) setStep('top');
    else setIdx(n);
  };
  const decided = () => {
    setHandled((h) => h + 1);
    advance();
  };

  const title = { done: 'What you did today', triage: 'Clear your Inbox', top: 'Top 3 for tomorrow', finish: 'All set' }[step];
  const stepNo = { done: 1, triage: 2, top: 3, finish: 3 }[step];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Nightly Review">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0 bg-black/60" onClick={onClose} />
        <motion.div
          initial={{ y: 40, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="surface-1 relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl border border-border sm:max-w-lg sm:rounded-2xl"
        >
          <div className="flex items-start justify-between gap-3 px-5 pb-2 pt-4">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-primary">
                <Moon className="h-3.5 w-3.5" /> Nightly Review · Step {stepNo} of 3
              </div>
              <h2 className="mt-0.5 text-xl font-extrabold tracking-tight">{title}</h2>
            </div>
            <button onClick={onClose} aria-label="Close" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-secondary">
              <X className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
            {step === 'done' && (
              <DoneStep tasks={doneToday} onNext={() => setStep(queue.length > 0 && current ? 'triage' : 'top')} count={queue.length} />
            )}

            {step === 'triage' && current && (
              <TriageCard
                key={current.id}
                task={current}
                position={idx + 1}
                total={queue.length}
                today={today}
                tomorrow={tomorrow}
                onTomorrow={() => {
                  rescheduleTask(current.id, tomorrow);
                  decided();
                }}
                onDay={(d) => {
                  rescheduleTask(current.id, d);
                  decided();
                }}
                onClaude={(claudeName) => {
                  updateTask(current.id, {
                    givenToClaude: claudeName,
                    delegation: 'AI',
                    status: 'BLOCKED',
                    blockReason: `With Claude (${claudeName})`,
                    isTop: false,
                  });
                  decided();
                }}
                onDelete={() => {
                  softDeleteTask(current.id);
                  decided();
                }}
                onSkip={advance}
              />
            )}
            {step === 'triage' && !current && (
              <div className="py-8 text-center">
                <p className="text-sm text-muted-foreground">Nothing left to sort.</p>
                <PrimaryButton onClick={() => setStep('top')}>Pick tomorrow’s Top 3</PrimaryButton>
              </div>
            )}

            {step === 'top' && <TopStep tomorrow={tomorrow} onSaved={() => setStep('finish')} />}

            {step === 'finish' && (
              <div className="space-y-3 py-6 text-center">
                <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
                <p className="text-lg font-bold">Done for tonight.</p>
                <p className="text-sm text-muted-foreground">
                  {handled > 0 ? `Sorted ${handled} item${handled === 1 ? '' : 's'}. ` : ''}
                  Your Top 3 will be waiting for you in the morning.
                </p>
                <PrimaryButton onClick={onClose}>Close</PrimaryButton>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

function PrimaryButton({ onClick, children, disabled }: { onClick: () => void; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-bold text-primary-foreground disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function DoneStep({ tasks, onNext, count }: { tasks: Task[]; onNext: () => void; count: number }) {
  return (
    <div>
      {tasks.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          Nothing ticked off today — that’s fine. Let’s set up tomorrow.
        </p>
      ) : (
        <>
          <p className="mb-2 text-sm font-semibold">
            {tasks.length} thing{tasks.length === 1 ? '' : 's'} done today 🎉
          </p>
          <ul className="divide-y divide-border/60 rounded-xl border border-border">
            {tasks.map((t) => (
              <li key={t.id} className="flex items-center gap-2.5 px-3.5 py-3 text-[15px]">
                <Check className="h-4 w-4 shrink-0 text-emerald-500" />
                <span className="min-w-0">{t.title}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <PrimaryButton onClick={onNext}>
        {count > 0 ? `Next: sort ${count} item${count === 1 ? '' : 's'}` : 'Next: pick tomorrow’s Top 3'} <ArrowRight className="h-4 w-4" />
      </PrimaryButton>
    </div>
  );
}

function TriageCard({
  task,
  position,
  total,
  today,
  tomorrow,
  onTomorrow,
  onDay,
  onClaude,
  onDelete,
  onSkip,
}: {
  task: Task;
  position: number;
  total: number;
  today: string;
  tomorrow: string;
  onTomorrow: () => void;
  onDay: (d: string) => void;
  onClaude: (c: ClaudeName) => void;
  onDelete: () => void;
  onSkip: () => void;
}) {
  const [mode, setMode] = useState<'none' | 'day' | 'claude'>('none');
  const [armed, setArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [reconnect, setReconnect] = useState(false);
  const late = isOverdue(task) ? calculateDaysOverdue(task.scheduledDate ?? task.dueDate, today) : 0;

  const give = async (c: ClaudeName) => {
    setBusy(true);
    setError('');
    setReconnect(false);
    const res = await giveToClaudeRequest(task.notes ? `${task.title}\n${task.notes}` : task.title, c, today);
    setBusy(false);
    if (res.ok) onClaude(c);
    else {
      setError(res.error || 'Could not add to the sheet');
      setReconnect(!!res.needsReconnect);
    }
  };

  const btn = 'flex min-h-[52px] items-center justify-center gap-2 rounded-xl border border-border px-3 text-[15px] font-semibold active:bg-secondary';

  return (
    <div>
      <div className="mb-2 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {position} of {total}
        </span>
        <span className={cn('rounded-full px-2 py-0.5 font-semibold', late > 0 ? 'bg-red-500/10 text-red-400' : 'bg-secondary')}>
          {late > 0 ? `${late} day${late === 1 ? '' : 's'} overdue` : 'Inbox'}
        </span>
      </div>
      <div className="rounded-xl border border-border bg-background/60 p-4">
        <p className="text-lg font-bold leading-snug">{task.title}</p>
        {task.notes && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{task.notes}</p>}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5">
        <button onClick={onTomorrow} className={btn}>
          Tomorrow
        </button>
        <button onClick={() => setMode(mode === 'day' ? 'none' : 'day')} className={cn(btn, mode === 'day' && 'border-primary text-primary')}>
          Pick a day
        </button>
        <button onClick={() => setMode(mode === 'claude' ? 'none' : 'claude')} className={cn(btn, mode === 'claude' && 'border-primary text-primary')}>
          <Bot className="h-4 w-4" /> Give to Claude
        </button>
        <button
          onClick={() => (armed ? onDelete() : setArmed(true))}
          onBlur={() => setArmed(false)}
          className={cn(btn, armed ? 'border-red-500 bg-red-500 text-white' : 'border-red-500/30 text-red-500')}
        >
          <Trash2 className="h-4 w-4" /> {armed ? 'Tap to confirm' : 'Delete'}
        </button>
      </div>

      {mode === 'day' && (
        <div className="mt-3 flex items-center gap-2">
          <input
            type="date"
            min={today}
            autoFocus
            onChange={(e) => e.target.value && onDay(e.target.value)}
            aria-label="Pick a day"
            className="min-h-[48px] flex-1 rounded-xl border border-border bg-transparent px-3 text-base"
          />
        </div>
      )}
      {mode === 'claude' && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-[12px] text-muted-foreground">Which Claude?</span>
          {CLAUDE_NAMES.map((c) => (
            <button key={c} disabled={busy} onClick={() => give(c)} className="min-h-[44px] rounded-full border border-border px-4 text-[14px] font-semibold disabled:opacity-50">
              {c}
            </button>
          ))}
        </div>
      )}
      {error && (
        <p className="mt-2 text-[13px] text-red-500">
          {error}{' '}
          {reconnect && (
            <a href="/api/integrations/google/connect?returnTo=/settings" className="font-semibold underline">
              Reconnect Google
            </a>
          )}
        </p>
      )}
      {armed && <p className="mt-2 text-[12px] text-muted-foreground">Deleted items go to Trash and can be restored.</p>}

      <button onClick={onSkip} className="mt-3 min-h-[44px] w-full text-[13px] font-semibold text-muted-foreground">
        Skip for now
      </button>
    </div>
  );
}

function TopStep({ tomorrow, onSaved }: { tomorrow: string; onSaved: () => void }) {
  const { tasks, rescheduleTask, updateTask } = useStore();
  const [more, setMore] = useState(false);

  const open = topLevel(tasks).filter((t) => t.status !== 'DONE' && !t.givenToClaude);
  const forTomorrow = open.filter((t) => t.scheduledDate === tomorrow);
  const others = open.filter((t) => t.scheduledDate !== tomorrow && !isInbox(t) && !isOverdue(t) && t.status !== 'BLOCKED');

  const [picked, setPicked] = useState<string[]>(() => forTomorrow.filter((t) => t.isTop).map((t) => t.id).slice(0, MAX_TOP));

  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= MAX_TOP ? p : [...p, id]));

  const save = () => {
    // Anything flagged Top for tomorrow but no longer picked loses the flag.
    forTomorrow.forEach((t) => t.isTop && !picked.includes(t.id) && updateTask(t.id, { isTop: false }));
    picked.forEach((id) => {
      const t = tasks.find((x) => x.id === id);
      if (!t) return;
      if (t.scheduledDate !== tomorrow) rescheduleTask(id, tomorrow);
      updateTask(id, { isTop: true });
    });
    onSaved();
  };

  const row = (t: Task) => {
    const on = picked.includes(t.id);
    const full = picked.length >= MAX_TOP && !on;
    return (
      <li key={t.id}>
        <button
          onClick={() => toggle(t.id)}
          disabled={full}
          aria-pressed={on}
          className={cn('flex min-h-[52px] w-full items-center gap-3 px-3.5 py-2 text-left', full && 'opacity-40')}
        >
          <span className={cn('flex h-6 w-6 shrink-0 items-center justify-center rounded-full border', on ? 'border-amber-500 bg-amber-500 text-white' : 'border-border')}>
            {on ? <Star className="h-3.5 w-3.5 fill-current" /> : null}
          </span>
          <span className="min-w-0 text-[15px] font-medium leading-snug">{t.title}</span>
        </button>
      </li>
    );
  };

  return (
    <div>
      <p className="mb-2 text-sm text-muted-foreground">
        Pick up to {MAX_TOP} things that matter most tomorrow.{' '}
        <span className="font-semibold text-foreground">
          {picked.length}/{MAX_TOP} picked
        </span>
      </p>
      {forTomorrow.length === 0 && others.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">
          No tasks for tomorrow yet. Add one with Quick Add, or reopen the review after sorting your Inbox.
        </p>
      ) : (
        <>
          {forTomorrow.length > 0 && <ul className="divide-y divide-border/60 rounded-xl border border-border">{forTomorrow.map(row)}</ul>}
          {others.length > 0 && (
            <div className="mt-3">
              <button onClick={() => setMore((v) => !v)} className="min-h-[44px] text-[13px] font-semibold text-primary">
                {more ? 'Hide other tasks' : `Choose from other tasks (${others.length})`}
              </button>
              {more && <ul className="mt-1 divide-y divide-border/60 rounded-xl border border-border">{others.map(row)}</ul>}
              {more && <p className="mt-1 text-[11px] text-muted-foreground">Picking one moves it to tomorrow.</p>}
            </div>
          )}
        </>
      )}
      <PrimaryButton onClick={save}>{picked.length === 0 ? 'Finish without a Top 3' : `Save my Top ${picked.length}`}</PrimaryButton>
    </div>
  );
}
