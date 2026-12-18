'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';
import { Task } from '@/lib/types';
import { taskDay } from '@/lib/work';
import { DndArea, Draggable, DropZone } from './dnd';
import { Sheet } from './ui';
import { useLayoutMode } from '@/lib/hooks/useLayoutMode';
import { TaskCard } from './TaskCard';
import { CheckBox, QuickAddBar, TaskRow, useCalendarColor, useToday, useToggleTask } from './TaskParts';

const ymd = (d: Date) => format(d, 'yyyy-MM-dd');

/** True once the viewport is at least `px` wide (false on first render so SSR and phones match). */
function useMinWidth(px: number) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`);
    const on = () => setOk(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [px]);
  return ok;
}

export function MonthView({ tasks, filter, onOpen }: { tasks: Task[]; filter: string; onOpen: (id: string) => void }) {
  const { rescheduleTask, setQuickAddDate } = useStore();
  const today = useToday();
  const color = useCalendarColor();
  const toggle = useToggleTask();
  const [cursor, setCursor] = useState(() => startOfMonth(new Date()));
  const [selected, setSelected] = useState(today);
  const [hideDone, setHideDone] = useState(false);
  const wide = useMinWidth(1024);
  const [dayOpen, setDayOpen] = useState(false);

  // The global + button adds to the day you're looking at.
  useEffect(() => {
    setQuickAddDate(selected === today ? null : selected);
    return () => setQuickAddDate(null);
  }, [selected, today, setQuickAddDate]);

  const pickDay = (key: string) => {
    setSelected(key);
    if (!wide) setDayOpen(true);
  };

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(cursor, { weekStartsOn: 1 }), end: endOfWeek(endOfMonth(cursor), { weekStartsOn: 1 }) }),
    [cursor]
  );

  const shown = useMemo(() => tasks.filter((t) => !(hideDone && t.status === 'DONE')), [tasks, hideDone]);
  const byDay = useMemo(() => {
    const m = new Map<string, Task[]>();
    for (const t of shown) {
      const d = taskDay(t);
      if (!d) continue;
      m.set(d, [...(m.get(d) ?? []), t]);
    }
    m.forEach((list) => list.sort((a, b) => Number(a.status === 'DONE') - Number(b.status === 'DONE')));
    return m;
  }, [shown]);
  const unscheduled = useMemo(() => shown.filter((t) => !taskDay(t) && t.status !== 'DONE'), [shown]);
  const selectedTasks = byDay.get(selected) ?? [];
  const [layout] = useLayoutMode();
  const boxes = layout === 'boxes';

  const onDrop = (taskId: string, overId: string) => {
    if (overId.startsWith('day:')) {
      rescheduleTask(taskId, overId.slice(4));
      setSelected(overId.slice(4));
    }
  };

  const dayTitle = selected === today ? 'Today' : format(parseISO(selected), 'EEEE d MMMM');
  const unscheduledList = unscheduled.length > 0 && (
    <section>
      <h3 className="mb-1 px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">Unscheduled · {unscheduled.length}</h3>
      <p className="mb-2 px-1 text-xs text-muted-foreground">{wide ? 'Drag onto a day to plan it.' : 'Open a task to give it a day.'}</p>
      <div className={boxes ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2' : 'space-y-2'}>
        {unscheduled.map((t) => {
          const el = boxes ? <TaskCard task={t} onOpen={(x) => onOpen(x.id)} /> : <TaskRow task={t} onOpen={(x) => onOpen(x.id)} compact />;
          return wide ? <Draggable key={t.id} id={t.id}>{el}</Draggable> : <React.Fragment key={t.id}>{el}</React.Fragment>;
        })}
      </div>
    </section>
  );

  /** Everything about the picked day: its tasks (tick, edit, drag out) and a one-line add. */
  const dayPanel = (
    <div className="space-y-3">
      <h3 className="px-1 text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {wide ? `${dayTitle} · ${selectedTasks.length}` : `${selectedTasks.length} task${selectedTasks.length === 1 ? '' : 's'}`}
      </h3>
      <div className="space-y-2">
        {selectedTasks.length === 0 && <p className="px-1 py-2 text-sm text-muted-foreground">Nothing on this day yet.</p>}
        <div className={boxes ? 'grid grid-cols-1 gap-2.5 sm:grid-cols-2' : 'space-y-2'}>
          {selectedTasks.map((t) => {
            const el = boxes ? <TaskCard task={t} onOpen={(x) => onOpen(x.id)} /> : <TaskRow task={t} onOpen={(x) => onOpen(x.id)} expandable />;
            return wide ? <Draggable key={t.id} id={t.id}>{el}</Draggable> : <React.Fragment key={t.id}>{el}</React.Fragment>;
          })}
        </div>
        <QuickAddBar date={selected} businessCode={filter === 'ALL' ? '' : filter} placeholder={`Add to ${format(parseISO(selected), 'd MMM')}…`} />
      </div>
    </div>
  );

  return (
    <DndArea
      onDrop={onDrop}
      renderOverlay={(id) => {
        const t = tasks.find((x) => x.id === id);
        return t ? <div className="max-w-[220px] truncate rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium">{t.title}</div> : null;
      }}
    >
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start lg:gap-5 lg:space-y-0">
        <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center">
            <button aria-label="Previous month" onClick={() => setCursor(addMonths(cursor, -1))} className="flex h-11 w-11 items-center justify-center rounded-full">
              <ChevronLeft className="h-5 w-5" />
            </button>
            <h2 className="min-w-[7.5rem] text-center text-base font-bold sm:min-w-[8.5rem]">{format(cursor, 'MMMM yyyy')}</h2>
            <button aria-label="Next month" onClick={() => setCursor(addMonths(cursor, 1))} className="flex h-11 w-11 items-center justify-center rounded-full">
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setHideDone((v) => !v)}
              aria-pressed={hideDone}
              aria-label={hideDone ? 'Show completed tasks' : 'Hide completed tasks'}
              className={cn('flex min-h-[40px] items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-xs font-semibold', hideDone ? 'border-primary text-primary' : 'border-border text-muted-foreground')}
            >
              {hideDone ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              <span className="hidden sm:inline">{hideDone ? 'Done hidden' : 'Hide done'}</span>
            </button>
            <button
              onClick={() => {
                setCursor(startOfMonth(new Date()));
                setSelected(today);
              }}
              className="min-h-[40px] whitespace-nowrap rounded-full border border-border px-3.5 text-xs font-semibold"
            >
              Today
            </button>
          </div>
        </div>

        <div className="surface-1 overflow-hidden rounded-xl border border-border">
          <div className="grid grid-cols-7 border-b border-border text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => (
              <div key={d} className="py-2">
                <span className="sm:hidden">{d[0]}</span>
                <span className="hidden sm:inline">{d}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((d) => {
              const key = ymd(d);
              const list = byDay.get(key) ?? [];
              const inMonth = isSameMonth(d, cursor);
              const isSel = key === selected;
              const isToday = key === today;
              return (
                <DropZone
                  key={key}
                  id={`day:${key}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => pickDay(key)}
                  onKeyDown={(e) => e.key === 'Enter' && pickDay(key)}
                  aria-label={format(d, 'EEEE d MMMM')}
                  className={cn('min-h-[64px] cursor-pointer border-b border-r border-border p-1 sm:min-h-[112px] sm:p-1.5', !inMonth && 'opacity-45', isSel && 'bg-primary/10')}
                  overClassName="!bg-primary/25 ring-2 ring-inset ring-primary"
                >
                  <div className="mb-1 flex justify-center sm:justify-start">
                    <span className={cn('flex h-[22px] min-w-[22px] items-center justify-center rounded-full px-1 text-[11px] font-bold', isToday && 'bg-red-500 text-white')}>{format(d, 'd')}</span>
                  </div>

                  {/* Phones: coloured bars (tap the day to read it below) */}
                  <div className="flex flex-col gap-[3px] sm:hidden">
                    {list.slice(0, 3).map((t) => (
                      <span key={t.id} className="h-1.5 rounded-full" style={{ background: color(t.businessCode), opacity: t.status === 'DONE' ? 0.3 : t.status === 'OVERDUE' ? 1 : 0.85 }} />
                    ))}
                    {list.length > 3 && <span className="text-center text-[9px] font-bold text-muted-foreground">+{list.length - 3}</span>}
                  </div>

                  {/* Larger screens: checkbox + title, draggable */}
                  <div className="hidden flex-col gap-0.5 sm:flex">
                    {list.slice(0, 4).map((t) => (
                      <Draggable key={t.id} id={t.id}>
                        <div className="flex items-center gap-1.5 rounded-md bg-secondary/60 px-1.5 py-1" onClick={(e) => e.stopPropagation()}>
                          <span className="-my-2.5 -ml-1.5 scale-[0.7]"><CheckBox checked={t.status === 'DONE'} onToggle={() => toggle(t)} color={color(t.businessCode)} /></span>
                          <button onClick={() => onOpen(t.id)} className={cn('min-w-0 flex-1 truncate text-left text-[11px] font-medium', t.status === 'DONE' && 'text-muted-foreground line-through', t.status === 'OVERDUE' && 'text-red-500')}>
                            {t.title}
                          </button>
                        </div>
                      </Draggable>
                    ))}
                    {list.length > 4 && <span className="px-1 text-[10px] font-bold text-muted-foreground">+{list.length - 4} more</span>}
                  </div>
                </DropZone>
              );
            })}
          </div>
        </div>


          {!wide && unscheduledList}
        </div>

        {wide ? (
          <aside className="space-y-5 lg:sticky lg:top-20">
            <div className="surface-1 rounded-xl border border-border p-4">{dayPanel}</div>
            {unscheduledList}
          </aside>
        ) : (
          <Sheet open={dayOpen} onClose={() => setDayOpen(false)} title={dayTitle}>
            {dayPanel}
          </Sheet>
        )}
      </div>
    </DndArea>
  );
}
