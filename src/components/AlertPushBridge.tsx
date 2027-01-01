import { useEffect } from 'react';
import { fetchAlerts, subscribeToAlerts } from '../lib/api';
import { handleIncomingAlert, initAlertPush, notifyUnseenAlerts } from '../lib/pushAlerts';
import type { AlertItem } from '../lib/showcase';

/**
 * Keeps the device in sync with admin-pushed alerts and shows the local
 * notification when an alert arrives while the app is open. It also pulls any
 * alerts published while the app was away as soon as the app is visible again.
 */
export default function AlertPushBridge() {
  useEffect(() => {
    let alive = true;
    initAlertPush();

    const refresh = async () => {
      try {
        const alerts = await fetchAlerts();
        if (!alive) return;
        await notifyUnseenAlerts(alerts);
      } catch {
        /* demo without migration, or offline */
      }
    };

    void refresh();

    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);

    const unsubscribe = subscribeToAlerts((alert: AlertItem) => {
      void (async () => {
        if (!alive) return;
        await handleIncomingAlert(alert);
        window.dispatchEvent(new CustomEvent('bv-alert-arrived', { detail: alert }));
      })();
    });

    return () => {
      alive = false;
      document.removeEventListener('visibilitychange', onVisible);
      unsubscribe?.();
    };
  }, []);

  return null;
}
