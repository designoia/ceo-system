'use client';
import { useInboxCount } from '@/lib/hooks/useInboxCount';
import { useSidebarCollapsed } from '@/lib/hooks/useSidebarCollapsed';
import { useApprovalsCount } from '@/lib/for-claude/useApprovals';
import { useTrackerBadge } from '@/lib/tracker/useTracker';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion } from 'framer-motion';
import { 
  Home, 
  Target, 
  FolderKanban, 
  CheckSquare, 
  BarChart3, 
  Settings,
  Sparkles,
  Bot,
  CalendarDays,
  Activity
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useStore } from '@/lib/store';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/goals', label: 'Goals', icon: Target },
  { href: '/projects', label: 'Projects', icon: FolderKanban },
  { href: '/claude', label: 'With Claude', icon: Bot },
  { href: '/tracker', label: 'Tracker', icon: Activity },
  { href: '/reviews', label: 'Reviews', icon: BarChart3 },
  { href: '/ai', label: 'AI Command Center', icon: Bot },
];

export function Sidebar() {
  const inboxCount = useInboxCount();
  const approvals = useApprovalsCount();
  const trackerRed = useTrackerBadge();
  const [collapsed] = useSidebarCollapsed();
  const pathname = usePathname();
  const { currentMonth, momentumStats } = useStore();

  return (
    <aside data-testid="sidebar" data-collapsed={collapsed} className={cn('hidden md:flex sticky top-0 self-start h-screen flex-col border-r border-border bg-card/60 p-4 backdrop-blur-md shrink-0 transition-[width] duration-200', collapsed ? 'w-[76px] items-center px-2' : 'w-64')}>
      {/* Brand Header */}
      <div className="flex items-center gap-3 px-3 py-3">
        <motion.div
          whileHover={{ rotate: 15, scale: 1.05 }}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm"
        >
          <Sparkles className="h-5 w-5" />
        </motion.div>
        <div className={cn(collapsed && 'hidden')}>
          <span className="font-bold text-foreground text-sm tracking-tight">CEO OS</span>
          <span className="block text-[11px] text-muted-foreground font-medium">5-Year Plan → Today</span>
        </div>
      </div>

      {/* Strategic Focus Pill */}
      {currentMonth && !collapsed && (
        <div className="mx-2 my-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
          <div className="text-[10px] font-semibold tracking-wider text-primary uppercase">
            Month Focus • {currentMonth.yearMonth}
          </div>
          <div className="mt-1 text-xs font-medium text-foreground line-clamp-2">
            {currentMonth.focusTitle}
          </div>
        </div>
      )}

      {/* Main Navigation */}
      <nav className="w-full flex-1 space-y-1 px-1">
        {NAV_ITEMS.map((item) => {
          const badge = (href: string) => (href === '/tasks' ? inboxCount : href === '/claude' ? approvals : href === '/tracker' ? trackerRed : 0) || null;
          const isActive = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              className={cn(
                collapsed && 'justify-center px-0',
                'relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                isActive
                  ? 'text-primary-foreground font-semibold shadow-sm'
                  : 'text-muted-foreground hover:bg-accent/60 hover:text-foreground'
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="sidebar-active-indicator"
                  className="absolute inset-0 rounded-xl bg-primary shadow-sm -z-10"
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
              <Icon className="h-4 w-4 relative z-10" />
              <span className={cn('relative z-10', collapsed && 'sr-only')}>{item.label}</span>
              {badge(item.href) && (
                <span
                  data-testid={`badge-${item.href.slice(1) || 'home'}`}
                  className={cn(
                    'relative z-10 rounded-full px-2 py-0.5 font-mono text-[11px] font-bold',
                    item.href === '/tracker' ? 'bg-red-500 text-white' : item.href === '/claude' ? 'bg-amber-500 text-black' : 'bg-primary/15 text-primary',
                    collapsed ? 'absolute right-1 top-0.5 px-1.5 py-0 text-[10px]' : 'ml-auto'
                  )}
                >
                  {badge(item.href)}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Momentum Badge & Settings */}
      <div className="border-t border-border pt-4 px-2 space-y-3">
        <div className={cn('flex items-center justify-between rounded-xl bg-accent/50 px-3 py-2 text-xs', collapsed && 'justify-center px-1')}>
          <span className={cn('text-muted-foreground', collapsed && 'hidden')}>Momentum</span>
          <span className="font-bold text-foreground flex items-center gap-1 font-mono">
            🔥 {momentumStats.currentStreak}d
            {momentumStats.bestStreak > 0 && !collapsed && (
              <span className="text-[10px] text-muted-foreground font-normal">
                (Best: {momentumStats.bestStreak}d)
              </span>
            )}
          </span>
        </div>

        <Link
          href="/settings"
          title={collapsed ? 'Settings' : undefined}
          className={cn(
            collapsed && 'justify-center px-0',
            'relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
            pathname === '/settings'
              ? 'text-foreground font-semibold bg-accent'
              : 'text-muted-foreground hover:bg-accent hover:text-foreground'
          )}
        >
          <Settings className="h-4 w-4" />
          <span className={cn(collapsed && 'sr-only')}>Settings</span>
        </Link>
      </div>
    </aside>
  );
}
