'use client';

import React, { useEffect, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { Reorder, useDragControls } from 'framer-motion';
import { useStore } from '@/lib/store';
import { Task } from '@/lib/types';
import { TaskRow } from './TaskParts';
import { TaskCard } from './TaskCard';

function Item({ task, onOpen, boxes, compact, onCommit }: { task: Task; onOpen: (t: Task) => void; boxes: boolean; compact: boolean; onCommit: () => void }) {
  const controls = useDragControls();
  return (
    <Reorder.Item value={task} dragListener={false} dragControls={controls} onDragEnd={onCommit} className="flex items-stretch gap-1.5" data-testid="top-item" style={{ position: 'relative' }}>
      <button
        type="button"
        aria-label={`Drag to reorder: ${task.title}`}
        data-testid="top-handle"
        onPointerDown={(e) => { e.preventDefault(); controls.start(e); }}
        className="flex w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-lg text-muted-foreground hover:bg-secondary active:cursor-grabbing"
      >
        <GripVertical className="h-4 w-4" />
      </button>
      <div className="min-w-0 flex-1">{boxes ? <TaskCard task={task} onOpen={onOpen} /> : <TaskRow task={task} onOpen={onOpen} compact={compact} showCalendar={!compact} />}</div>
    </Reorder.Item>
  );
}

/** The Top 3, draggable by the handle on the left. The new order is saved. */
export function ReorderTop({ tops, onOpen, boxes = false, compact = false }: { tops: Task[]; onOpen: (t: Task) => void; boxes?: boolean; compact?: boolean }) {
  const { updateTask } = useStore();
  const [items, setItems] = useState(tops);
  const key = tops.map((t) => `${t.id}:${t.status}`).join('|');
  useEffect(() => setItems(tops), [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const commit = () => {
    items.forEach((t, i) => {
      if (t.topOrder !== i || !t.isTop) updateTask(t.id, { topOrder: i, isTop: true });
    });
  };

  return (
    <Reorder.Group axis="y" values={items} onReorder={setItems} className="space-y-2" data-testid="top-list">
      {items.map((t) => (
        <Item key={t.id} task={t} onOpen={onOpen} boxes={boxes} compact={compact} onCommit={commit} />
      ))}
    </Reorder.Group>
  );
}
