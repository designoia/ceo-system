/** Show a system notification. Uses the service worker (the only way on Android), falls back to the page. */
export async function showSystemNotification(title: string, body: string, opts: { tag?: string; url?: string } = {}): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return false;
  const options: NotificationOptions & { data?: unknown } = {
    body,
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-192.png',
    tag: opts.tag,
    data: { url: opts.url || '/' },
  };
  try {
    if ('serviceWorker' in navigator) {
      const reg = await Promise.race([navigator.serviceWorker.ready, new Promise<undefined>((r) => setTimeout(() => r(undefined), 1500))]);
      if (reg) {
        await reg.showNotification(title, options);
        return true;
      }
    }
    new Notification(title, options);
    return true;
  } catch {
    return false;
  }
}

export const notificationsSupported = () => typeof window !== 'undefined' && 'Notification' in window;
