'use client';

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Plus, FolderKanban, CheckCircle2, Circle, Calendar, ArrowRight, Lightbulb, Bot } from 'lucide-react';
import { useStore } from '@/lib/store';
import { TaskSheet } from '@/components/work/TaskSheet';
import { Task, TaskStatus } from '@/lib/types';
import { useIsMobile } from '@/lib/hooks/useIsMobile';
import { useCloseOnRouteChange } from '@/lib/hooks/useCloseOnRouteChange';
import { DESIGNOIA_MOTION } from '@/lib/motion';
import { INITIAL_AI_BOTS } from '@/lib/ai/bot-catalog';

type PaletteItem = {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  action: () => void;
  task?: Task;
};

export function CommandPalette() {
  const router = useRouter();
  const isMobile = useIsMobile();
  const {
    isCommandPaletteOpen,
    setCommandPaletteOpen,
    setQuickAddOpen,
    tasks,
    projects,
    completeTask,
    undoTaskCompletion,
    openScheduleModal,
    addTask,
  } = useStore();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [drawerTask, setDrawerTask] = useState<Task | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const close = React.useCallback(() => setCommandPaletteOpen(false), [setCommandPaletteOpen]);

  // Globally-mounted overlay — must not survive a route change, or its
  // backdrop (above the bottom nav's z-index) silently blocks the app.
  useCloseOnRouteChange(isCommandPaletteOpen, close);
  useCloseOnRouteChange(Boolean(drawerTask), () => setDrawerTask(null));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const typing = (el: EventTarget | null) => {
        const n = el as HTMLElement | null;
        return !!n && (n.tagName === 'INPUT' || n.tagName === 'TEXTAREA' || n.isContentEditable);
      };
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (e.shiftKey) {
          // Ctrl/Cmd+Shift+K: search tasks and notes
          setQuickAddOpen(false);
          setCommandPaletteOpen(!isCommandPaletteOpen);
        } else {
          // Ctrl/Cmd+K: quick add (saves to the Inbox), from any screen
          setCommandPaletteOpen(false);
          setQuickAddOpen(true);
        }
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target) && !isCommandPaletteOpen) {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
      if (e.key === 'Escape' && isCommandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setCommandPaletteOpen, setQuickAddOpen]);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      if (!isMobile) setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [isCommandPaletteOpen, isMobile]);

  const items: PaletteItem[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result: PaletteItem[] = [];

    if (q) {
      result.push({
        id: 'add-task',
        label: `Add task "${query.trim()}"`,
        hint: 'Enter',
        icon: <Plus className="h-4 w-4" />,
        action: () => {
          addTask({ title: query.trim(), businessCode: '', priority: 'P2', status: 'INBOX' });
          close();
        },
      });
    } else {
      result.push({
        id: 'add-task-open',
        label: 'Add task',
        icon: <Plus className="h-4 w-4" />,
        action: () => {
          close();
          setQuickAddOpen(true);
        },
      });
      result.push({
        id: 'capture-idea',
        label: 'Capture idea',
        hint: 'Goes to Inbox',
        icon: <Lightbulb className="h-4 w-4" />,
        action: () => {
          close();
          setQuickAddOpen(true);
        },
      });
      result.push({
        id: 'create-project',
        label: 'Create project',
        icon: <FolderKanban className="h-4 w-4" />,
        action: () => {
          close();
          router.push('/projects?new=1');
        },
      });
      result.push({
        id: 'open-ai-command-center',
        label: 'Open AI Command Center',
        hint: 'AI Business Team',
        icon: <Bot className="h-4 w-4 text-primary" />,
        action: () => {
          close();
          router.push('/ai');
        },
      });
    }

    const matchedBots = q
      ? INITIAL_AI_BOTS.filter(
          (b) =>
            b.name.toLowerCase().includes(q) ||
            b.category.toLowerCase().includes(q) ||
            b.description.toLowerCase().includes(q)
        ).slice(0, 4)
      : [];

    for (const b of matchedBots) {
      result.push({
        id: `bot-${b.slug}`,
        label: b.name,
        hint: `AI ${b.category}`,
        icon: <Bot className="h-4 w-4 text-primary" />,
        action: () => {
          close();
          router.push(`/ai/bots/${b.slug}`);
        },
      });
    }

    const alive = tasks.filter((t) => !t.isDeleted);
    const parentOf = (t: Task) => (t.parentTaskId ? alive.find((p) => p.id === t.parentTaskId) : t);
    const seen = new Set<string>();
    const matchedTasks: Task[] = [];
    for (const t of alive) {
      const hit = q ? t.title.toLowerCase().includes(q) || (t.notes ?? '').toLowerCase().includes(q) : !t.parentTaskId && t.status === 'TODAY';
      const p = hit ? parentOf(t) : undefined;
      if (p && !seen.has(p.id)) { seen.add(p.id); matchedTasks.push(p); }
    }
    matchedTasks.splice(8);
    const noteHint = (t: Task) => {
      const n = (t.notes ?? '');
      const i = q ? n.toLowerCase().indexOf(q) : -1;
      if (i < 0 || t.title.toLowerCase().includes(q)) return null;
      return `Notes: …${n.slice(Math.max(0, i - 12), i + 28).replace(/\s+/g, ' ')}…`;
    };

    for (const t of matchedTasks) {
      result.push({
        id: `task-${t.id}`,
        label: t.title,
        hint: noteHint(t) ?? (t.repeat ? 'Repeating' : t.status === 'DONE' ? 'Done' : t.status),
        icon: t.status === 'DONE' ? <CheckCircle2 className="h-4 w-4 text-emerald-500" /> : <Circle className="h-4 w-4" />,
        action: () => {
          close();
          setDrawerTask(t);
        },
        task: t,
      });
    }

    const matchedProjects = q
      ? projects.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 4)
      : [];

    for (const p of matchedProjects) {
      result.push({
        id: `project-${p.id}`,
        label: p.name,
        hint: 'Open project',
        icon: <FolderKanban className="h-4 w-4" />,
        action: () => {
          close();
          router.push('/projects');
        },
      });
    }

    return result;
  }, [query, tasks, projects, addTask, router, setQuickAddOpen, close]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  const handleKeyDownInput = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(0, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      items[selectedIndex]?.action();
    }
  };

  return (
    <>
      <AnimatePresence>
        {isCommandPaletteOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={close}
              className="fixed inset-0 z-[60] bg-black/50"
            />

            {isMobile ? (
              <motion.div
                drag="y"
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.4 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > 100 || info.velocity.y > 500) close();
                }}
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={DESIGNOIA_MOTION.bottomSheet}
                className="fixed inset-x-0 bottom-0 z-[60] max-h-[80vh] surface-2 border-t border-border shadow-2xl rounded-t-2xl pb-[env(safe-area-inset-bottom,16px)] flex flex-col"
              >
                <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                  <div className="h-1 w-9 rounded-full bg-border" />
                </div>

                <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-border shrink-0">
                  <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search tasks and notes…"
                    className="flex-1 min-w-0 bg-transparent text-[16px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                  />
                </div>

                <div className="overflow-y-auto py-1.5">
                  {items.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[13px] text-muted-foreground">No matches</div>
                  ) : (
                    items.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => item.action()}
                        className="w-full flex items-center gap-3 px-4 py-3 min-h-[44px] text-left active:bg-secondary/60 transition-colors"
                      >
                        <span className="text-muted-foreground shrink-0">{item.icon}</span>
                        <span className="text-[14px] text-foreground flex-1 min-w-0 truncate">{item.label}</span>
                        {item.hint && (
                          <span className="text-[11px] text-muted-foreground shrink-0">{item.hint}</span>
                        )}
                      </button>
                    ))
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: -8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="fixed left-1/2 top-[18%] z-[60] w-full max-w-lg -translate-x-1/2 rounded-xl border border-border surface-2 shadow-2xl overflow-hidden"
              >
                <div className="flex items-center gap-2.5 px-4 py-3 border-b border-border">
                  <Search className="h-4 w-4 text-muted-foreground shrink-0" />
                  <input
                    ref={inputRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={handleKeyDownInput}
                    placeholder="Search tasks, notes and projects…"
                    className="flex-1 bg-transparent text-[14px] text-foreground placeholder:text-muted-foreground/60 focus:outline-none"
                  />
                  <kbd className="text-[10px] text-muted-foreground/60 font-mono border border-border rounded px-1.5 py-0.5">
                    Esc
                  </kbd>
                </div>

                <div className="max-h-[360px] overflow-y-auto py-1.5">
                  {items.length === 0 ? (
                    <div className="px-4 py-6 text-center text-[12px] text-muted-foreground">No matches</div>
                  ) : (
                    items.map((item, idx) => (
                      <div
                        key={item.id}
                        onMouseEnter={() => setSelectedIndex(idx)}
                        className={`w-full flex items-center gap-2 px-4 py-2 transition-colors ${
                          idx === selectedIndex ? 'bg-secondary' : ''
                        }`}
                      >
                        {item.task ? (
                          <button
                            onClick={() =>
                              item.task!.status === 'DONE'
                                ? undoTaskCompletion(item.task!.id)
                                : completeTask(item.task!.id, item.task!.estimatedMinutes)
                            }
                            title="Complete"
                            className="text-muted-foreground hover:text-primary transition-colors shrink-0"
                          >
                            {item.icon}
                          </button>
                        ) : (
                          <span className="text-muted-foreground shrink-0">{item.icon}</span>
                        )}

                        <button onClick={() => item.action()} className="flex-1 min-w-0 text-left">
                          <span className="text-[13px] text-foreground truncate block">{item.label}</span>
                        </button>

                        {item.task && (
                          <button
                            onClick={() => openScheduleModal(item.task!)}
                            title="Schedule"
                            className="text-muted-foreground hover:text-primary transition-colors shrink-0"
                          >
                            <Calendar className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {(!item.task || item.hint?.startsWith('Notes:')) && item.hint && (
                          <span className="text-[10px] text-muted-foreground font-mono shrink-0">{item.hint}</span>
                        )}
                        {idx === selectedIndex && <ArrowRight className="h-3.5 w-3.5 text-primary shrink-0" />}
                      </div>
                    ))
                  )}
                </div>
              </motion.div>
            )}
          </>
        )}
      </AnimatePresence>

      <TaskSheet taskId={drawerTask?.id ?? null} onClose={() => setDrawerTask(null)} />
    </>
  );
}
