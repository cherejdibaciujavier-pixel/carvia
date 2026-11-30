import { supabase } from './supabase';

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY ?? '').trim(),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? '').trim(),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID ?? '').trim(),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? '').trim(),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '').trim(),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID ?? '').trim(),
};

const vapidKey = (import.meta.env.VITE_FIREBASE_VAPID_KEY ?? '').trim();

/**
 * A dedicated scope keeps the FCM worker and the Workbox PWA worker apart.
 * Registering at "/" would let one replace the other.
 */
const MESSAGING_SCOPE = '/firebase-cloud-messaging-push-scope/';

export const pushSupported =
  typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;

export const pushConfigured = Boolean(
  vapidKey && firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId,
);

/** True once the browser has been granted notification permission. */
export const pushGranted = () => pushSupported && Notification.permission === 'granted';

export interface PushResult {
  ok: boolean;
  token: string | null;
  message: string;
}

type SessionCreds = { userId: string; accessToken: string | null };

async function sessionCreds(): Promise<SessionCreds | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user) return null;
  return { userId: data.session.user.id, accessToken: data.session.access_token ?? null };
}

function messagingWorkerUrl() {
  const params = new URLSearchParams(firebaseConfig);
  return `/firebase-messaging-sw.js?${params.toString()}`;
}

async function registerMessagingWorker() {
  const existing = await navigator.serviceWorker.getRegistration(MESSAGING_SCOPE);
  if (existing) return existing;
  return navigator.serviceWorker.register(messagingWorkerUrl(), { scope: MESSAGING_SCOPE });
}

/** Hands the token to the worker so it can persist it with the user's session. */
async function handTokenToWorker(registration: ServiceWorkerRegistration, token: string) {
  const creds = await sessionCreds();
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!creds || !url || !anonKey) return;

  const target = registration.active ?? registration.waiting ?? registration.installing;
  target?.postMessage({
    type: 'SAVE_FCM_TOKEN',
    token,
    supabaseUrl: url.replace(/\/$/, ''),
    supabaseAnonKey: anonKey,
    userId: creds.userId,
    accessToken: creds.accessToken,
  });
}

async function requestFcmToken(): Promise<{ token: string | null; message: string }> {
  if (!pushConfigured) return { token: null, message: 'Firebase keys are not configured.' };
  try {
    const [{ initializeApp, getApps, getApp }, { getToken, getMessaging, isSupported }] =
      await Promise.all([import('firebase/app'), import('firebase/messaging')]);

    if (!(await isSupported())) {
      return { token: null, message: 'This browser cannot receive background push.' };
    }

    const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
    const registration = await registerMessagingWorker();
    const token = await getToken(getMessaging(app), {
      vapidKey,
      serviceWorkerRegistration: registration,
    });
    if (token) await handTokenToWorker(registration, token);
    return { token: token ?? null, message: token ? 'Background push ready.' : 'No token issued.' };
  } catch (error) {
    return {
      token: null,
      message: error instanceof Error ? error.message : 'Push registration failed.',
    };
  }
}

/**
 * Requests permission and, when Firebase is configured, obtains an FCM token
 * bound to the push worker. Without Firebase keys the app keeps using in-app
 * banners and device alerts, and says so plainly.
 */
export async function enablePushNotifications(): Promise<PushResult> {
  if (!pushSupported) {
    return {
      ok: false,
      token: null,
      message: 'Push notifications are not supported in this browser.',
    };
  }

  const permission = pushGranted() ? 'granted' : await Notification.requestPermission();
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

  const { token, message } = await requestFcmToken();
  return {
    ok: true,
    token,
    message: token ? 'Background push notifications enabled.' : message,
  };
}

/**
 * Permission already granted on an earlier visit: refresh the token silently so
 * the stored row never goes stale. Returns null when there is nothing to do.
 */
export async function syncPushToken(): Promise<string | null> {
  if (!pushGranted() || !pushConfigured) return null;
  const { token } = await requestFcmToken();
  return token;
}

export function showLocalNotification(title: string, body: string) {
  if (!pushSupported || Notification.permission !== 'granted') return;
  try {
    new Notification(title, { body, icon: '/icons/icon-192.png', badge: '/icons/icon-192.png' });
  } catch {
    /* Some mobile browsers require a service worker notification. */
  }
}
