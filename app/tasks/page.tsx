'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { MoreHorizontal, Settings2, Trash2, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { useCalendarFilter } from '@/lib/hooks/useCalendarFilter';
import { Task } from '@/lib/types';
import { topLevel } from '@/lib/work';
import { describeRepeat } from '@/lib/repeat';
import { PageTransition } from '@/components/motion/PageTransition';
import { TrashModal } from '@/components/tasks/TrashModal';
import { CalendarChips, ManageCalendarsSheet } from '@/components/work/CalendarChips';
import { QuickAddBar, TaskRow, useToday } from '@/components/work/TaskParts';
import { TaskSheet } from '@/components/work/TaskSheet';
import { LayoutToggle } from '@/components/work/LayoutToggle';
import { CardGrid } from '@/components/work/TaskCard';
import { useLayoutMode } from '@/lib/hooks/useLayoutMode';

function Section({
  title,
  tone,
  tasks,
  onOpen,
  hint,
  boxes,
  id,
}: {
  title: string;
  tone?: 'red' | 'muted';
  tasks: Task[];
  onOpen: (t: Task) => void;
  hint?: string;
  boxes?: boolean;
  id?: string;
}) {
  if (tasks.length === 0) return null;
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-2 flex items-baseline gap-2 px-1">
        <h2 className={cn('text-[11px] font-bold uppercase tracking-[0.12em]', tone === 'red' ? 'text-red-500' : 'text-muted-foreground')}>{title}</h2>
        <span className="text-[11px] text-muted-foreground">{tasks.length}</span>
        {hint && <span className="ml-auto text-[11px] text-muted-foreground">{hint}</span>}
      </div>
      {boxes ? (
        <CardGrid tasks={tasks} onOpen={onOpen} />
      ) : (
        <div className="space-y-2">
          {tasks.map((t) => (
            <TaskRow key={t.id} task={t} onOpen={onOpen} expandable withStatus />
          ))}
        </div>
      )}
    </section>
  );
}

type Tab = 'all' | 'overdue' | 'today' | 'inbox' | 'upcoming' | 'blocked' | 'repeating' | 'done';

export default function TasksPage() {
  const { tasks, deletedTasks, clearAllTasks } = useStore();
  const [filter, setFilter] = useCalendarFilter();
  const [openId, setOpenId] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [manage, setManage] = useState(false);
  const [trash, setTrash] = useState(false);
  const [showDone, setShowDone] = useState(false);
  const today = useToday();
  const [layout] = useLayoutMode();
  const boxes = layout === 'boxes';
  const [tab, setTab] = useState<Tab>('all');

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('section');
    if (q && ['overdue', 'today', 'inbox', 'upcoming', 'blocked', 'repeating', 'done'].includes(q)) {
      setTab(q as Tab);
      if (q === 'done') setShowDone(true);
    }
  }, []);

  const groups = useMemo(() => {
    const all = topLevel(tasks).filter((t) => filter === 'ALL' || t.businessCode === filter);
    const list = all.filter((t) => !t.repeat);
    const by = (...s: Task['status'][]) => list.filter((t) => s.includes(t.status));
    const date = (t: Task) => t.scheduledDate || t.dueDate || '9999';
    return {
      total: all.length,
      repeating: all.filter((t) => t.repeat),
      overdue: by('OVERDUE').sort((a, b) => date(a).localeCompare(date(b))),
      today: by('TODAY'),
      inbox: by('INBOX', 'BACKLOG'),
      upcoming: by('NEXT', 'THIS_WEEK').sort((a, b) => date(a).localeCompare(date(b))),
      blocked: by('BLOCKED'),
      done: by('DONE').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? '')),
    };
  }, [tasks, filter]);

  const left = groups.overdue.length + groups.today.length;
  const open = (t: Task) => setOpenId(t.id);
  const show = (k: Tab) => tab === 'all' || tab === k;
  const tabs: { key: Tab; label: string; n: number }[] = [
    { key: 'all', label: 'All', n: groups.total - groups.done.length - groups.repeating.length },
    { key: 'overdue', label: 'Overdue', n: groups.overdue.length },
    { key: 'today', label: 'Today', n: groups.today.length },
    { key: 'inbox', label: 'Inbox', n: groups.inbox.length },
    { key: 'upcoming', label: 'Upcoming', n: groups.upcoming.length },
    { key: 'blocked', label: 'Pending', n: groups.blocked.length },
    { key: 'repeating', label: 'Repeating', n: groups.repeating.length },
    { key: 'done', label: 'Done', n: groups.done.length },
  ];

  return (
    <PageTransition className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Tasks</h1>
          <p className="text-sm text-muted-foreground">
            {groups.total === 0 ? 'Nothing here yet' : left === 0 ? 'All clear for today' : `${left} left for today`}
          </p>
        </div>
        <div className="flex items-center gap-2">
        <LayoutToggle />
        <div className="relative">
          <button onClick={() => setMenu((v) => !v)} aria-label="More" className="flex h-11 w-11 items-center justify-center rounded-full border border-border">
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {menu && (
            <>
              <div className="fixed inset-0 z-30" onClick={() => setMenu(false)} />
              <div className="surface-2 absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-xl border border-border shadow-xl">
                <button onClick={() => { setMenu(false); setManage(true); }} className="flex min-h-[48px] w-full items-center gap-3 px-4 text-left text-sm hover:bg-secondary">
                  <Settings2 className="h-4 w-4" /> Manage calendars
                </button>
                <button onClick={() => { setMenu(false); setTrash(true); }} className="flex min-h-[48px] w-full items-center gap-3 px-4 text-left text-sm hover:bg-secondary">
                  <Trash2 className="h-4 w-4" /> Recently deleted ({deletedTasks.length})
                </button>
                <button
                  onClick={() => {
                    setMenu(false);
                    if (confirm('Delete ALL tasks? Your calendars, goals and projects stay.')) clearAllTasks();
                  }}
                  className="flex min-h-[48px] w-full items-center gap-3 border-t border-border px-4 text-left text-sm text-red-500 hover:bg-secondary"
                >
                  <XCircle className="h-4 w-4" /> Clear all tasks
                </button>
              </div>
            </>
          )}
        </div>
        </div>
      </div>

      <CalendarChips value={filter} onChange={setFilter} />
      <QuickAddBar businessCode={filter === 'ALL' ? '' : filter} placeholder="Add to Inbox — press Enter" showOptions />

      {groups.total === 0 && (
        <div className="rounded-2xl border border-dashed border-border px-6 py-12 text-center">
          <p className="text-[15px] font-semibold">Start by typing a task above.</p>
          <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">New tasks land in your <b>Inbox</b>. Pick their day in the Nightly Review, or open one to choose a day.</p>
        </div>
      )}

      {groups.total > 0 && (
        <div role="tablist" aria-label="Jump to section" data-testid="section-tabs" className="sticky top-0 z-20 -mx-4 flex gap-1.5 overflow-x-auto bg-background/95 px-4 py-2 backdrop-blur [scrollbar-width:none]">
          {tabs.map((t) => (
            <button
              key={t.key}
              role="tab"
              aria-selected={tab === t.key}
              onClick={() => {
                setTab(t.key);
                if (t.key === 'done') setShowDone(true);
              }}
              className={cn(
                'flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-semibold transition-colors',
                tab === t.key ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground'
              )}
            >
              {t.label}
              <span className="font-mono text-[11px] opacity-80">{t.n}</span>
            </button>
          ))}
        </div>
      )}

      {show('overdue') && <Section title="Overdue" tone="red" tasks={groups.overdue} onOpen={open} boxes={boxes} />}
      {show('today') && <Section title="Today" tasks={groups.today} onOpen={open} boxes={boxes} />}
      {show('inbox') && <Section title="Inbox" tasks={groups.inbox} onOpen={open} boxes={boxes} />}
      {show('upcoming') && <Section title="Upcoming" tasks={groups.upcoming} onOpen={open} boxes={boxes} />}
      {show('blocked') && <Section title="Blocked" tasks={groups.blocked} onOpen={open} boxes={boxes} />}
      {show('repeating') && groups.repeating.length > 0 && (
        <section>
          <div className="mb-2 flex items-baseline gap-2 px-1">
            <h2 className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Repeating</h2>
            <span className="text-[11px] text-muted-foreground">{groups.repeating.length}</span>
            <a href="/tracker?tab=habits" className="ml-auto text-[11px] font-semibold text-primary">Habit grid →</a>
          </div>
          <div className="space-y-2">
            {groups.repeating.map((t) => (
              <button key={t.id} onClick={() => open(t)} className="surface-1 flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border border-border px-3.5 text-left">
                <span className="text-[15px] font-medium">{t.title}</span>
                <span className="shrink-0 text-xs text-muted-foreground">{describeRepeat(t.repeat!)}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {tab !== 'all' && tabs.find((t) => t.key === tab)!.n === 0 && (
        <p className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">Nothing in {tabs.find((t) => t.key === tab)!.label} 🎉</p>
      )}

      {(tab === 'all' || tab === 'done') && groups.done.length > 0 && (
        <section>
          <button onClick={() => setShowDone((v) => !v)} className="mb-2 flex min-h-[40px] items-center gap-2 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
            Done · {groups.done.length}
            <span className="font-medium normal-case tracking-normal">{showDone ? 'Hide' : 'Show'}</span>
          </button>
          {showDone && (boxes ? (
            <CardGrid tasks={groups.done.slice(0, 30)} onOpen={open} />
          ) : (
            <div className="space-y-2">
              {groups.done.slice(0, 30).map((t) => (
                <TaskRow key={t.id} task={t} onOpen={open} withStatus />
              ))}
            </div>
          ))}
        </section>
      )}

      <TaskSheet taskId={openId} onClose={() => setOpenId(null)} />
      <ManageCalendarsSheet open={manage} onClose={() => setManage(false)} />
      <TrashModal isOpen={trash} onClose={() => setTrash(false)} />
    </PageTransition>
  );
}
