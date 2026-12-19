'use client';

import React, { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { cn } from '@/lib/utils';
import { NotifyPrefs, useNotifyPrefs } from '@/lib/notify/prefs';
import { notificationsSupported, showSystemNotification } from '@/lib/notify/show';

const OPTIONS: { key: keyof Omit<NotifyPrefs, 'enabled'>; label: string; hint: string }[] = [
  { key: 'morning', label: 'Morning Top 3', hint: 'At your morning time (7:30 by default)' },
  { key: 'approvals', label: 'Needs your approval', hint: 'When Claude asks for a decision' },
  { key: 'tracker', label: 'Tracker problems', hint: 'When something turns red / FIX' },
  { key: 'habits', label: 'Habits left today', hint: 'At 8 PM' },
  { key: 'review', label: 'Nightly Review', hint: 'At 9 PM' },
];

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={cn('relative h-7 w-12 shrink-0 rounded-full transition-colors', on ? 'bg-primary' : 'bg-secondary')}
    >
      <span className={cn('absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform', on ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function NotificationsCard() {
  const [prefs, update] = useNotifyPrefs();
  const [perm, setPerm] = useState<NotificationPermission | 'unsupported'>('default');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    setPerm(notificationsSupported() ? Notification.permission : 'unsupported');
  }, []);

  const turnOn = async (on: boolean) => {
    if (!on) return update({ enabled: false });
    if (!notificationsSupported()) return setMsg('This browser cannot show notifications.');
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    setPerm(p);
    if (p === 'granted') {
      update({ enabled: true });
      setMsg('');
      showSystemNotification('Notifications are on', 'You will get the reminders you chose here.', { tag: 'welcome' });
    } else {
      update({ enabled: false });
      setMsg('Permission was blocked. Allow notifications for this site in your browser settings, then try again.');
    }
  };

  return (
    <section id="notifications" className="surface-1 scroll-mt-24 rounded-2xl border border-border p-5" aria-label="Notifications">
      <div className="mb-1 flex items-center gap-2">
        {prefs.enabled ? <Bell className="h-4 w-4 text-primary" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
        <h3 className="text-sm font-bold">Notifications</h3>
        <div className="ml-auto"><Switch on={prefs.enabled && perm === 'granted'} onChange={turnOn} label="Notifications" /></div>
      </div>
      <p className="mb-3 text-sm text-muted-foreground">Reminders pop up on this device while the app is open or installed on your home screen. Saved per device.</p>

      {perm === 'unsupported' && <p className="mb-2 text-[13px] text-amber-500">This browser can’t show notifications. On iPhone, add the app to your Home Screen first.</p>}
      {perm === 'denied' && <p className="mb-2 text-[13px] text-amber-500">Notifications are blocked for this site. Allow them in your browser’s site settings.</p>}
      {msg && <p className="mb-2 text-[13px] text-amber-500" role="alert">{msg}</p>}

      <ul className={cn('divide-y divide-border rounded-xl border border-border', !(prefs.enabled && perm === 'granted') && 'opacity-50')}>
        {OPTIONS.map((o) => (
          <li key={o.key} className="flex min-h-[56px] items-center gap-3 px-3.5 py-2">
            <div className="min-w-0 flex-1">
              <div className="text-[14px] font-medium">{o.label}</div>
              <div className="text-[12px] text-muted-foreground">{o.hint}</div>
            </div>
            <Switch on={prefs[o.key]} onChange={(v) => update({ [o.key]: v })} label={o.label} />
          </li>
        ))}
      </ul>

      <button
        type="button"
        disabled={!(prefs.enabled && perm === 'granted')}
        onClick={async () => setMsg((await showSystemNotification('Test notification', 'If you can read this, reminders work on this device.', { tag: 'test' })) ? 'Sent. Check your notifications.' : 'Could not show it.')}
        className="mt-3 min-h-[44px] rounded-xl border border-border px-4 text-sm font-semibold disabled:opacity-40"
      >
        Send a test
      </button>
      <p className="mt-2 text-[11px] text-muted-foreground">Reminders can’t arrive while the app is fully closed. Keep it installed and open in the background.</p>
    </section>
  );
}
