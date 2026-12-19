'use client';

import React from 'react';
import { Plus, Bell, Sparkles, Menu, Search } from 'lucide-react';
import { useSidebarCollapsed } from '@/lib/hooks/useSidebarCollapsed';
import { ThemeMenu } from '@/components/layout/ThemeSwitch';
import { useStore } from '@/lib/store';
import Link from 'next/link';
import { useNotifyPrefs } from '@/lib/notify/prefs';

export function Header() {
  const { setQuickAddOpen, setCommandPaletteOpen, settings } = useStore();
  const [collapsed, toggleSidebar] = useSidebarCollapsed();
  const [prefs] = useNotifyPrefs();

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={toggleSidebar}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-expanded={!collapsed}
          data-testid="sidebar-toggle"
          className="hidden h-10 w-10 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground md:flex"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground font-bold shadow-sm">
          <Sparkles className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-base font-semibold tracking-tight text-foreground sm:text-lg">
            CEO OS
          </h1>
          <p className="hidden text-xs text-muted-foreground sm:block">
            5-Year Plan → Today's Action
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setCommandPaletteOpen(true)}
          aria-label="Search tasks and notes"
          title="Search (Ctrl/⌘ + Shift + K, or /)"
          data-testid="search-button"
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Search className="h-4 w-4" />
        </button>
        <ThemeMenu />
        <Link
          href="/settings#notifications"
          title="Notifications"
          aria-label="Notification settings"
          data-testid="bell-link"
          className="relative flex h-10 w-10 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Bell className="h-4 w-4" />
          {!prefs.enabled && <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-primary" aria-hidden />}
        </Link>

        {/* Desktop only — mobile's primary capture action is the bottom nav's + button */}
        <button
          id="global-quick-add-btn"
          onClick={() => setQuickAddOpen(true)}
          className="hidden md:flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs sm:text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Quick Add</span>
          <kbd className="hidden ml-1 rounded bg-primary-foreground/20 px-1.5 py-0.5 text-[10px] text-primary-foreground sm:inline-block font-mono">
            ⌘K
          </kbd>
        </button>
      </div>
    </header>
  );
}
