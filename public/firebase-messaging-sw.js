/* Infricar: Firebase Cloud Messaging background worker.
 *
 * Registered with an explicit narrow scope
 * (/firebase-cloud-messaging-push-scope/) so it never replaces the Workbox PWA
 * worker at "/". Config arrives as query parameters when the page registers
 * this worker, so no project keys are hardcoded here.
 */
/* global importScripts, firebase, clients */

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

const params = new URL(self.location.href).searchParams;

const config = {
  apiKey: params.get('apiKey') || '',
  authDomain: params.get('authDomain') || '',
  projectId: params.get('projectId') || '',
  storageBucket: params.get('storageBucket') || '',
  messagingSenderId: params.get('messagingSenderId') || '',
  appId: params.get('appId') || '',
};

const configured = Boolean(
  config.apiKey && config.projectId && config.messagingSenderId && config.appId,
);

if (configured) {
  try {
    firebase.initializeApp(config);
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      const notification = payload.notification || {};
      const data = payload.data || {};
      const options = {
        body: notification.body || 'You have a new cockpit alert.',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        tag: data.tag || undefined,
        data: { url: data.url || '/app', ...data },
      };
      return self.registration.showNotification(notification.title || 'Infricar', options);
    });
  } catch (error) {
    console.warn('[Infricar] messaging worker init skipped', error);
  }
}

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = (event.notification.data && event.notification.data.url) || '/app';
  const url = new URL(target, self.location.origin).href;

  event.waitUntil(
    (async () => {
      const clientList = await clients.matchAll({ type: 'window', includeUncontrolled: true });
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin)) {
          await client.focus();
          if ('navigate' in client) await client.navigate(url);
          return;
        }
      }
      await clients.openWindow(url);
    })(),
  );
});

/**
 * The page hands over a freshly minted FCM token together with the signed-in
 * session, and this worker writes it to `profiles.fcm_token` with the user's own
 * token so row level security still applies. The page also writes it directly;
 * this path keeps registration working when the page is backgrounded mid-flight.
 */
self.addEventListener('message', (event) => {
  const payload = event.data || {};
  if (payload.type !== 'SAVE_FCM_TOKEN') return;
  event.waitUntil(saveFcmToken(payload).catch(() => undefined));
});

async function saveFcmToken(payload) {
  const { token, supabaseUrl, supabaseAnonKey, userId, accessToken } = payload;
  if (!token || !supabaseUrl || !supabaseAnonKey || !userId) return null;

  const response = await fetch(
    `${supabaseUrl}/rest/v1/profiles?id=eq.${encodeURIComponent(userId)}`,
    {
      method: 'PATCH',
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${accessToken || supabaseAnonKey}`,
        'Content-Type': 'application/json',
        Prefer: 'return=minimal',
      },
      body: JSON.stringify({ fcm_token: token }),
    },
  );

  if (!response.ok && response.status !== 204) {
    console.warn('[Infricar] token store failed', response.status);
    return null;
  }
  return token;
}
