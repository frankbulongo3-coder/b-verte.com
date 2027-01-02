/* BVERTE — minimal service worker for alert notifications.
 * We deliberately do not cache app assets here, so a deployment never serves
 * a stale dashboard or API response. */

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(event.request));
});

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = { body: event.data ? event.data.text() : '' };
  }
  const title = data.title || 'BVERTE';
  const options = {
    body: data.body || data.description || '',
    icon: '/logo.svg',
    badge: '/logo.svg',
    tag: data.tag || 'bverte-alert',
    renotify: true,
    data: { url: data.url || '/alerts', alertId: data.alertId || null },
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  const notification = event.notification;
  notification.close();
  const url = (notification.data && notification.data.url) || '/alerts';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });
      for (const client of windows) {
        if ('focus' in client) {
          try {
            if ('navigate' in client) await client.navigate(url);
          } catch {
            /* navigation can be refused; focusing is still useful */
          }
          return client.focus();
        }
      }
      if (self.clients.openWindow) return self.clients.openWindow(url);
      return undefined;
    })(),
  );
});
