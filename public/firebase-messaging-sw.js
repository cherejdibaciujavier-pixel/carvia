/* Infricar: Firebase Cloud Messaging background worker.
 * Config arrives as query parameters when the page registers this worker;
 * no secrets are committed here. */
/* global importScripts, firebase */

importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js');

try {
  const params = new URL(self.location.href).searchParams;
  const config = {
    apiKey: params.get('apiKey') || '',
    authDomain: params.get('authDomain') || '',
    projectId: params.get('projectId') || '',
    storageBucket: params.get('storageBucket') || '',
    messagingSenderId: params.get('messagingSenderId') || '',
    appId: params.get('appId') || '',
  };

  if (config.apiKey && config.projectId && config.messagingSenderId && config.appId) {
    firebase.initializeApp(config);
    const messaging = firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      const title = payload.notification?.title || 'Infricar';
      const options = {
        body: payload.notification?.body || 'You have a new cockpit alert.',
        icon: '/icons/icon-192.png',
        badge: '/icons/icon-192.png',
        data: payload.data || {},
      };
      self.registration.showNotification(title, options);
    });
  }
} catch (error) {
  console.warn('[Infricar] messaging worker init skipped', error);
}
