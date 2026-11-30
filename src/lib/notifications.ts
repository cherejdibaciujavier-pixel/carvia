const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID ?? '').trim(),
};

const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '').trim();

export const pushSupported =
  typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;

export const pushConfigured = Boolean(
  vapidKey && firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

export interface PushResult {
  ok: boolean;
  token: string | null;
  message: string;
}

/**
 * Requests notification permission and, when Firebase is configured, obtains an
 * FCM token tied to the service worker. Without Firebase env keys the app keeps
 * using in-app banners and historic alerts, and says so plainly.
 */
export async function enablePushNotifications(): Promise<PushResult> {
  if (!pushSupported) {
    return {
      ok: false,
      token: null,
      message: 'Push notifications are not supported in this browser.',
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    return {
      ok: false,
      token: null,
      message: 'Notifications were blocked. In-app alerts will still appear.',
    };
  }

  if (!pushConfigured) {
    return {
      ok: true,
      token: null,
      message: 'Alerts enabled on this device. Add Firebase keys for background push.',
    };
  }

  try {
    const [{ initializeApp, getApps, getApp }, { getToken, getMessaging, isSupported }] =
      await Promise.all([
      import('firebase/app'),
      import('firebase/messaging'),
    ]);

    if (!(await isSupported())) {
      return {
        ok: true,
        token: null,
        message: 'This browser cannot receive background push. Device alerts are on.',
      };
    }

    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const params = new URLSearchParams(
      Object.entries(firebaseConfig).reduce<Record<string, string>>((acc, [key, value]) => {
        acc[key] = value;
        return acc;
      }, {}),
    );
    const registration = await navigator.serviceWorker.register(
      `/firebase-messaging-sw.js?${params.toString()}`,
    );
    const token = await getToken(getMessaging(app), {
      vapidKey,
      serviceWorkerRegistration: registration,
    });

    return {
      ok: true,
      token: token ?? null,
      message: token ? 'Background push notifications enabled.' : 'Device alerts enabled.',
    };
  } catch (error) {
    return {
      ok: false,
      token: null,
      message:
        error instanceof Error
          ? `Push registration failed: ${error.message}`
          : 'Push registration failed.',
    };
  }
}

export function showLocalNotification(title: string, body: string) {
  if (!pushSupported || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' });
  } catch {
    /* Some mobile browsers require a service worker notification. */
  }
}
