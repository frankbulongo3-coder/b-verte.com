import { LocalNotifications } from '@capacitor/local-notifications';
import type { AlertItem } from './showcase';
import { isNativeApp } from './native';

export type AlertPushPermission = 'granted' | 'denied' | 'default' | 'unsupported';

const PUSH_PREF_KEY = 'bv-push-alerts';
const SEEN_KEY = 'bv-push-seen-alert-ids';
const CHANNEL_ID = 'bverte-alerts';

function readSeen(): string[] {
  try {
    const value = JSON.parse(localStorage.getItem(SEEN_KEY) || '[]');
    return Array.isArray(value) ? (value as string[]) : [];
  } catch {
    return [];
  }
}

function saveSeen(ids: string[]) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify([...new Set(ids)].slice(-500)));
  } catch {
    /* storage unavailable */
  }
}

function readSettings(): Record<string, boolean> {
  try {
    const value = JSON.parse(localStorage.getItem('bv-settings') || '{}');
    return value && typeof value === 'object' ? (value as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

export function shouldNotifyAlert(alert: AlertItem): boolean {
  const settings = readSettings();
  if (alert.verified) return settings['notif-alerts'] !== false;
  return settings['notif-community'] === true;
}

export function isAlertPushPreferred(): boolean {
  try {
    const value = localStorage.getItem(PUSH_PREF_KEY);
    return value === null ? true : value === '1';
  } catch {
    return false;
  }
}

export function setAlertPushPreferred(enabled: boolean) {
  try {
    localStorage.setItem(PUSH_PREF_KEY, enabled ? '1' : '0');
  } catch {
    /* storage unavailable */
  }
}

export async function getAlertPushPermission(): Promise<AlertPushPermission> {
  if (isNativeApp()) {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.permission === 'granted'
    ? 'granted'
    : Notification.permission === 'denied'
      ? 'denied'
      : 'default';
}

export async function requestAlertPushPermission(): Promise<AlertPushPermission> {
  if (isNativeApp()) {
    try {
      const { display } = await LocalNotifications.requestPermissions();
      return display === 'granted' ? 'granted' : display === 'denied' ? 'denied' : 'default';
    } catch {
      return 'unsupported';
    }
  }
  if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
  return Notification.requestPermission();
}

export async function enableAlertPush(): Promise<AlertPushPermission> {
  const status = await requestAlertPushPermission();
  if (status === 'granted') setAlertPushPreferred(true);
  return status;
}

export function disableAlertPush() {
  setAlertPushPreferred(false);
}

export async function isAlertPushActive(): Promise<boolean> {
  return (await getAlertPushPermission()) === 'granted' && isAlertPushPreferred();
}

export async function registerAlertServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (isNativeApp()) return null;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return null;
  try {
    return await navigator.serviceWorker.register('/sw.js');
  } catch {
    return null;
  }
}

async function initNativeNotifications() {
  if (!isNativeApp()) return;
  try {
    await LocalNotifications.createChannel({
      id: CHANNEL_ID,
      name: 'Alertes BVERTE',
      description: 'Alertes climat, santé et environnement',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
  } catch {
    /* channel may already exist or the platform may not need it */
  }
  try {
    await LocalNotifications.addListener('localNotificationActionPerformed', (action) => {
      const url = (action.notification.extra as { url?: string } | undefined)?.url;
      if (typeof url === 'string' && url.startsWith('/')) {
        window.location.assign(url);
      }
    });
  } catch {
    /* listener is best-effort */
  }
}

export function initAlertPush() {
  if (isNativeApp()) {
    void initNativeNotifications();
  } else {
    void registerAlertServiceWorker();
  }
}

function alertNotificationId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

export async function showAlertNotification(alert: AlertItem): Promise<boolean> {
  if (isNativeApp()) {
    try {
      const { display } = await LocalNotifications.checkPermissions();
      if (display !== 'granted') return false;
      await LocalNotifications.schedule({
        notifications: [
          {
            id: alertNotificationId(alert.id),
            title: alert.title,
            body: alert.description,
            largeBody: alert.action || undefined,
            channelId: CHANNEL_ID,
            extra: { alertId: alert.id, url: '/alerts' },
          },
        ],
      });
      return true;
    } catch {
      return false;
    }
  }

  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  const options: NotificationOptions = {
    body: alert.description,
    icon: '/logo.svg',
    badge: '/logo.svg',
    tag: `bverte-alert-${alert.id}`,
    data: { alertId: alert.id, url: '/alerts' },
  };

  if (!('serviceWorker' in navigator)) {
    try {
      new Notification(alert.title, options);
      return true;
    } catch {
      return false;
    }
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    await registration.showNotification(alert.title, options);
    return true;
  } catch {
    return false;
  }
}

export function markAlertsSeen(ids: string[]) {
  saveSeen([...readSeen(), ...ids]);
}

/** Shows local notifications for admin alerts the device has not seen yet. */
export async function notifyUnseenAlerts(alerts: AlertItem[]): Promise<number> {
  const status = await getAlertPushPermission();
  if (status !== 'granted' || !isAlertPushPreferred()) return 0;

  const seen = new Set(readSeen());
  const unseen = alerts.filter((alert) => !seen.has(alert.id));
  if (unseen.length === 0) return 0;

  let shown = 0;
  for (const alert of unseen.filter(shouldNotifyAlert).slice(0, 5)) {
    if (await showAlertNotification(alert)) shown += 1;
  }
  // Mark every fetched alert as seen so an old backlog cannot flood the device.
  saveSeen([...readSeen(), ...unseen.map((alert) => alert.id)]);
  return shown;
}

/** Handles a realtime / storage alert while the app is open. */
export async function handleIncomingAlert(alert: AlertItem): Promise<boolean> {
  const status = await getAlertPushPermission();
  if (status !== 'granted' || !isAlertPushPreferred()) return false;
  if (!shouldNotifyAlert(alert)) return false;

  const seen = new Set(readSeen());
  if (seen.has(alert.id)) return false;
  const shown = await showAlertNotification(alert);
  if (shown) saveSeen([...seen, alert.id]);
  return shown;
}
