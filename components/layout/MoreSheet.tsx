'use client';

import React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderKanban, Target, BarChart3, Settings, X, Bot, Activity } from 'lucide-react';
import { useApprovalsCount } from '@/lib/for-claude/useApprovals';
import { useTrackerBadge } from '@/lib/tracker/useTracker';
import { DESIGNOIA_MOTION } from '@/lib/motion';

const MORE_ITEMS = [
  { href: '/goals', label: 'Goals', icon: Target, desc: '5-year plan & roadmap' },
  { href: '/projects', label: 'Projects', icon: FolderKanban, desc: 'Initiatives & progress' },
  { href: '/claude', label: 'With Claude', icon: Bot, desc: 'Tasks you gave to Claude' },
  { href: '/tracker', label: 'Tracker', icon: Activity, desc: 'Automations, SEO, habits' },
  { href: '/reviews', label: 'Reviews', icon: BarChart3, desc: 'Weekly & monthly review' },
  { href: '/ai', label: 'AI Command Center', icon: Bot, desc: 'Specialized AI business assistants' },
  { href: '/settings', label: 'Settings', icon: Settings, desc: 'Reset, backup & integrations' },
];

export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const approvals = useApprovalsCount();
  const trackerRed = useTrackerBadge();
  const badgeFor = (href: string) => (href === '/claude' ? approvals : href === '/tracker' ? trackerRed : 0);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            onClick={onClose}
            className="fixed inset-0 z-50 bg-black/50 md:hidden"
          />
          <motion.div
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.4 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 100 || info.velocity.y > 500) onClose();
            }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={DESIGNOIA_MOTION.bottomSheet}
            className="fixed inset-x-0 bottom-0 z-50 surface-1 border-t border-border shadow-2xl rounded-t-2xl pb-[env(safe-area-inset-bottom,16px)] md:hidden"
          >
            <div className="flex justify-center pt-2.5 pb-1">
              <div className="h-1 w-9 rounded-full bg-border" />
            </div>
            <div className="flex items-center justify-between px-5 py-2">
              <span className="text-sm font-semibold text-foreground">More</span>
              <button onClick={onClose} className="rounded-md p-1.5 text-muted-foreground hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[65dvh] space-y-1 overflow-y-auto px-3 pb-4">
              {MORE_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onClose}
                    className="flex items-center gap-3 rounded-lg px-3 py-3 min-h-[44px] hover:bg-secondary transition-colors"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-secondary text-foreground shrink-0">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-medium text-foreground">{item.label}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{item.desc}</div>
                    </div>
                    {badgeFor(item.href) > 0 && (
                      <span data-testid={`more-badge-${item.href.slice(1)}`} className={`ml-auto rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${item.href === '/tracker' ? 'bg-red-500 text-white' : 'bg-amber-500 text-black'}`}>
                        {badgeFor(item.href)}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
