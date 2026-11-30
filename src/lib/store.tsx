import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import { CONSENT_UPDATED_EVENT, readConsent } from './consent';
import { demoGarage, emptyGarage } from './demo-seed';
import { clearDemoPhoto, DEMO_PHOTO_EVENT, loadAllDemoPhotos } from './demoPhotoStore';
import { TUNING_PARTS } from './catalog';
import { estimateValue } from './depreciation';
import { entitlementsFor, type Entitlements } from './entitlements';
import {
  DEFAULT_FRAMING,
  FRAMING_EVENT,
  hydrateFraming,
  readFraming,
  setFramingMode,
  type PhotoFraming,
} from './photoFraming';
import { removeVehicleStorage, resolveVehiclePhotoUrl, storagePathFromUrl } from './vehiclePhoto';
import {
  buildMaintenanceSchedule,
  ruleFor,
} from './maintenance';
import type {
  AppliedPart,
  CookiePreferences,
  FuelInput,
  FuelLog,
  GarageState,
  MaintenanceInput,
  MaintenanceLog,
  NewVehicleInput,
  Profile,
  SubscriptionTier,
  TripLog,
  TuningPart,
  Vehicle,
} from './types';
import { isoDate, safeParseJson, uid, uuid } from './utils';

/* -------------------------------------------------------------------------- */
/*                                   Auth                                     */
/* -------------------------------------------------------------------------- */

interface AppUser {
  id: string;
  email: string;
}

interface LocalAccount {
  id: string;
  email: string;
  tier: SubscriptionTier;
  accepted_terms_at: string;
}

interface AuthContextValue {
  user: AppUser | null;
  profile: Profile | null;
  loading: boolean;
  cloud: boolean;
  /** True only in development (or explicit opt-in) without Supabase. */
  localAuth: boolean;
  /** True when a tier change may be applied without a billing backend. */
  canSelfActivate: boolean;
  signIn: (email: string, password: string) => Promise<{ error?: string; message?: string }>;
  signUp: (
    email: string,
    password: string,
    acceptedTerms: boolean,
  ) => Promise<{ error?: string; message?: string }>;
  signOut: () => Promise<void>;
  /** GDPR Article 17 erasure: server routine, device caches, then sign out. */
  deleteAccount: () => Promise<{ error?: string }>;
  setSubscription: (tier: SubscriptionTier) => Promise<void>;
  updateCookiePreferences: (preferences: CookiePreferences) => Promise<void>;
  setFcmToken: (token: string | null) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const LOCAL_ACCOUNTS_KEY = 'carvia.local-accounts.v1';
const LOCAL_SESSION_KEY = 'carvia.local-session.v1';

/**
 * The device-local auth fallback is a development convenience only. A
 * production build without Supabase fails closed instead of letting anyone
 * create an unverified local account (and self-grant Premium).
 */
const LOCAL_AUTH_ENABLED =
  !isSupabaseConfigured &&
  (import.meta.env.DEV || import.meta.env.VITE_ENABLE_LOCAL_AUTH === 'true');

const CLOUD_AUTH_REQUIRED =
  'Cloud authentication is not configured in this build. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.';

function readLocalAccounts(): Record<string, LocalAccount> {
  if (typeof window === 'undefined') return {};
  return safeParseJson<Record<string, LocalAccount>>(
    window.localStorage.getItem(LOCAL_ACCOUNTS_KEY),
    {},
  );
}

function writeLocalAccounts(accounts: Record<string, LocalAccount>) {
  window.localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function readLocalSession(): LocalAccount | null {
  if (typeof window === 'undefined') return null;
  return safeParseJson<LocalAccount | null>(window.localStorage.getItem(LOCAL_SESSION_KEY), null);
}

function authError(message: string) {
  return { error: message };
}

function profileFromRow(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    email: String(row.email ?? ''),
    subscription_tier: row.subscription_tier === 'premium' ? 'premium' : 'free',
    accepted_terms_at: (row.accepted_terms_at as string | null) ?? null,
    cookie_preferences: (row.cookie_preferences as CookiePreferences | null) ?? null,
    fcm_token: (row.fcm_token as string | null) ?? null,
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (id: string, email: string) => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) {
      console.warn('[Infricar] profile read failed', error.message);
    }
    if (data) return profileFromRow(data as Record<string, unknown>);

    const { data: created, error: insertError } = await supabase
      .from('profiles')
      .upsert({ id, email, subscription_tier: 'free' })
      .select('*')
      .maybeSingle();
    if (insertError) {
      console.warn('[Infricar] profile bootstrap failed', insertError.message);
      return {
        id,
        email,
        subscription_tier: 'free' as const,
        accepted_terms_at: null,
        cookie_preferences: null,
        fcm_token: null,
        created_at: new Date().toISOString(),
      };
    }
    return created ? profileFromRow(created as Record<string, unknown>) : null;
  }, []);

  const applySession = useCallback(
    async (session: Session | null) => {
      if (!session?.user) {
        setUser(null);
        setProfile(null);
        return;
      }
      const email = session.user.email ?? '';
      setUser({ id: session.user.id, email });
      const loaded = await loadProfile(session.user.id, email);
      setProfile(
        loaded ?? {
          id: session.user.id,
          email,
          subscription_tier: 'free',
          accepted_terms_at: null,
          cookie_preferences: null,
          fcm_token: null,
          created_at: new Date().toISOString(),
        },
      );
    },
    [loadProfile],
  );

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    async function bootstrap() {
      if (supabase) {
        const { data } = await supabase.auth.getSession();
        if (!cancelled) await applySession(data.session);
        if (!cancelled) setLoading(false);
        const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
          void applySession(session);
        });
        unsubscribe = () => subscription.subscription.unsubscribe();
        if (cancelled) unsubscribe();
        return;
      }

      const account = LOCAL_AUTH_ENABLED ? readLocalSession() : null;
      if (!cancelled && account) {
        setUser({ id: account.id, email: account.email });
        setProfile({
          id: account.id,
          email: account.email,
          subscription_tier: account.tier,
          accepted_terms_at: account.accepted_terms_at,
          cookie_preferences: null,
          fcm_token: null,
          created_at: account.accepted_terms_at,
        });
      }
      if (!cancelled) setLoading(false);
    }

    void bootstrap();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [applySession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes('@')) return authError('Enter a valid email address.');
    if (password.length < 6) return authError('Password must be at least 6 characters.');

    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalized,
        password,
      });
      return error ? authError(error.message) : {};
    }

    const accounts = readLocalAccounts();
    const existing = accounts[normalized];
          if (!LOCAL_AUTH_ENABLED) return authError(CLOUD_AUTH_REQUIRED);

      const account: LocalAccount =
        existing ?? {
          id: uid('user'),
          email: normalized,
          tier: 'free',
          accepted_terms_at: new Date().toISOString(),
        };
    accounts[normalized] = account;
    writeLocalAccounts(accounts);
    window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(account));
    setUser({ id: account.id, email: account.email });
    setProfile({
      id: account.id,
      email: account.email,
      subscription_tier: account.tier,
      accepted_terms_at: account.accepted_terms_at,
      cookie_preferences: null,
      fcm_token: null,
      created_at: account.accepted_terms_at,
    });
    return {};
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, acceptedTerms: boolean) => {
      const normalized = email.trim().toLowerCase();
      if (!normalized || !normalized.includes('@')) return authError('Enter a valid email address.');
      if (password.length < 8) return authError('Use at least 8 characters for your password.');
      if (!acceptedTerms)
        return authError('You must accept the Terms of Service and Privacy Policy to continue.');
      if (!supabase && !LOCAL_AUTH_ENABLED) return authError(CLOUD_AUTH_REQUIRED);

      const acceptedAt = new Date().toISOString();

      if (supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normalized,
          password,
          options: {
            data: { accepted_terms_at: acceptedAt },
            emailRedirectTo: `${window.location.origin}/app`,
          },
        });
        if (error) return authError(error.message);
        if (!data.session) {
          return {
            message: 'Account created. Check your inbox to confirm your email, then sign in.',
          };
        }
        const loaded = await loadProfile(data.session.user.id, normalized);
        if (loaded) setProfile(loaded);
        return {};
      }

      const accounts = readLocalAccounts();
      if (accounts[normalized]) return authError('An account with this email already exists.');
      const account: LocalAccount = {
        id: uid('user'),
        email: normalized,
        tier: 'free',
        accepted_terms_at: acceptedAt,
      };
      accounts[normalized] = account;
      writeLocalAccounts(accounts);
      window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify(account));
      setUser({ id: account.id, email: account.email });
      setProfile({
        id: account.id,
        email: account.email,
        subscription_tier: 'free',
        accepted_terms_at: acceptedAt,
        cookie_preferences: null,
        fcm_token: null,
        created_at: acceptedAt,
      });
      return {};
    },
    [loadProfile],
  );

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    setUser(null);
    setProfile(null);
  }, []);

  const deleteAccount = useCallback(async () => {
    if (!user) return { error: 'Sign in before deleting an account.' };

    if (supabase) {
      const { error } = await supabase.rpc('delete_my_account');
      if (error) {
        console.warn('[Infricar] account deletion failed', error.message);
        return {
          error:
            'The secure deletion routine is not available yet. Apply supabase/security_hardening.sql, then try again. Your data has not been changed.',
        };
      }
    }

    // Remove device copies: garage cache, local account, vault metadata, framing.
    window.localStorage.removeItem(cacheKey(user.id));
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    window.localStorage.removeItem('carvia.cloud-documents.v1');
    for (const key of Object.keys(window.localStorage)) {
      if (key.startsWith('carvia.photo-framing') || key.startsWith('carvia.photoFraming')) {
        window.localStorage.removeItem(key);
      }
    }

    const accounts = readLocalAccounts();
    for (const [email, account] of Object.entries(accounts)) {
      if (account.id === user.id) delete accounts[email];
    }
    writeLocalAccounts(accounts);

    if (supabase) await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    return {};
  }, [user]);

  const setSubscription = useCallback(
    async (tier: SubscriptionTier) => {
      /* Cloud tiers are written by the Stripe webhook with the service role. */
      if (supabase) {
        console.warn('[Infricar] subscription_tier is server-managed; client update refused.');
        return;
      }
      if (!LOCAL_AUTH_ENABLED) return;
      setProfile((prev) => (prev ? { ...prev, subscription_tier: tier } : prev));
      const account = readLocalSession();
      if (account) {
        const accounts = readLocalAccounts();
        accounts[account.email] = { ...account, tier };
        writeLocalAccounts(accounts);
        window.localStorage.setItem(LOCAL_SESSION_KEY, JSON.stringify({ ...account, tier }));
      }
    },
    [],
  );

  const updateCookiePreferences = useCallback(
    async (preferences: CookiePreferences) => {
      setProfile((prev) => (prev ? { ...prev, cookie_preferences: preferences } : prev));
      if (supabase && user) {
        const { error } = await supabase
          .from('profiles')
          .update({ cookie_preferences: preferences })
          .eq('id', user.id);
        if (error) console.warn('[Infricar] cookie preference sync failed', error.message);
      }
    },
    [user],
  );

  const setFcmToken = useCallback(
    async (token: string | null) => {
      setProfile((prev) => (prev ? { ...prev, fcm_token: token } : prev));
      if (supabase && user) {
        await supabase.from('profiles').update({ fcm_token: token }).eq('id', user.id);
      }
    },
    [user],
  );

  const refreshProfile = useCallback(async () => {
    if (supabase && user) {
      const loaded = await loadProfile(user.id, user.email);
      if (loaded) setProfile(loaded);
    }
  }, [loadProfile, user]);

  // Cookie choices are stored locally first. Once the visitor signs in, bring
  // that choice into their profile, and keep it in sync if they change it later.
  useEffect(() => {
    if (!user || !profile) return;
    const syncConsent = () => {
      const local = readConsent();
      if (!local) return;
      const cloudTime = profile.cookie_preferences?.updated_at;
      if (cloudTime && new Date(cloudTime).getTime() >= new Date(local.updated_at).getTime()) return;
      void updateCookiePreferences(local);
    };
    syncConsent();
    window.addEventListener(CONSENT_UPDATED_EVENT, syncConsent);
    return () => window.removeEventListener(CONSENT_UPDATED_EVENT, syncConsent);
  }, [profile, updateCookiePreferences, user]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      profile,
      loading,
      cloud: isSupabaseConfigured,
      localAuth: LOCAL_AUTH_ENABLED,
      canSelfActivate: LOCAL_AUTH_ENABLED,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      setSubscription,
      updateCookiePreferences,
      setFcmToken,
      refreshProfile,
    }),
    [
      user,
      profile,
      loading,
      signIn,
      signUp,
      signOut,
      deleteAccount,
      setSubscription,
      updateCookiePreferences,
      setFcmToken,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}

/* -------------------------------------------------------------------------- */
/*                                  Garage                                    */
/* -------------------------------------------------------------------------- */

export type GarageMode = 'demo' | 'live';

/** Honest state for the Live Sync pill. `local` means the demo garage. */
export type SyncStatus = 'synced' | 'syncing' | 'offline' | 'local';

export interface ActionResult {
  ok: boolean;
  error?: string;
  code?: 'FREE_LIMIT' | 'NOT_FOUND' | 'UNKNOWN';
}

interface GarageContextValue {
  mode: GarageMode;
  tier: SubscriptionTier;
  isPremium: boolean;
  /** Resolved Free/Pro capability flags for the active tier. */
  entitlements: Entitlements;
  /** Demo-only: flip the preview between the Pro and Free experience. */
  setPreviewTier: (tier: SubscriptionTier) => void;
  loading: boolean;
  syncStatus: SyncStatus;
  /** Bumps after each successful cloud refresh so dependent views reload. */
  syncRevision: number;
  garage: GarageState;
  activeVehicle: Vehicle | null;
  activeVehicleId: string | null;
  setActiveVehicle: (id: string) => void;
  addVehicle: (input: NewVehicleInput) => ActionResult & { vehicle?: Vehicle };
  updateVehicleMileage: (vehicleId: string, mileage: number) => void;
  updateVehicleDetails: (vehicleId: string, details: VehicleDetailsInput) => ActionResult;
  setVehiclePhoto: (vehicleId: string, url: string, path?: string | null) => void;
  /** Demo: back to the seeded studio photo. Live: clears the owner photo. */
  resetVehiclePhoto: (vehicleId: string) => void;
  deleteVehicle: (vehicleId: string) => void;
  addMaintenance: (vehicleId: string, input: MaintenanceInput) => ActionResult;
  addFuelLog: (vehicleId: string, input: FuelInput) => ActionResult;
  confirmTrip: (tripId: string) => ActionResult;
  dismissTrip: (tripId: string) => void;
  registerDetectedTrip: (vehicleId: string, distanceKm: number) => ActionResult;
  togglePart: (vehicleId: string, part: TuningPart) => ActionResult;
  clearParts: (vehicleId: string) => void;
  maintenanceFor: (vehicleId: string) => MaintenanceLog[];
  fuelFor: (vehicleId: string) => FuelLog[];
  tripsFor: (vehicleId: string) => TripLog[];
  upgradeLocally: () => Promise<{ ok: boolean; message?: string }>;
  allParts: TuningPart[];
}

const GarageContext = createContext<GarageContextValue | null>(null);

const cacheKey = (userId: string) => `carvia.garage.v1.${userId}`;

const DEMO_TIER_KEY = 'carvia.demo.tier.v1';

/** The demo opens fully unlocked so every Pro surface can be explored. */
function readDemoTier(): SubscriptionTier {
  if (typeof window === 'undefined') return 'premium';
  return window.localStorage.getItem(DEMO_TIER_KEY) === 'free' ? 'free' : 'premium';
}

function readCachedGarage(userId: string): GarageState {
  if (typeof window === 'undefined') return emptyGarage();
  return safeParseJson<GarageState>(window.localStorage.getItem(cacheKey(userId)), emptyGarage());
}

export interface VehicleDetailsInput {
  engine: string;
  current_mileage: number;
  purchase_mileage: number;
  purchase_price: number;
}

function withValue(vehicle: Vehicle, mileage = vehicle.current_mileage): Vehicle {
  const next = { ...vehicle, current_mileage: Math.max(vehicle.current_mileage, Math.round(mileage)) };
  return { ...next, current_estimated_value: estimateValue(next) };
}

export function GarageProvider({
  mode,
  children,
}: {
  mode: GarageMode;
  children: ReactNode;
}) {
  const auth = useAuth();
  const user = auth.user;
  const [demoTier, setDemoTier] = useState<SubscriptionTier>(readDemoTier);
  const tier: SubscriptionTier =
    mode === 'demo' ? demoTier : auth.profile?.subscription_tier ?? 'free';
  const isPremium = tier === 'premium';
  const entitlements = useMemo(() => entitlementsFor(tier), [tier]);

  const setPreviewTier = useCallback(
    (next: SubscriptionTier) => {
      if (mode !== 'demo') return;
      setDemoTier(next);
      window.localStorage.setItem(DEMO_TIER_KEY, next);
    },
    [mode],
  );

  const [garage, setGarage] = useState<GarageState>(() =>
    mode === 'demo' ? demoGarage() : emptyGarage(),
  );
  const [activeVehicleId, setActiveVehicleId] = useState<string | null>(() =>
    mode === 'demo' ? demoGarage().vehicles[0]?.id ?? null : null,
  );
  const [loading, setLoading] = useState(mode === 'live');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(mode === 'demo' ? 'local' : 'syncing');
  const [syncRevision, setSyncRevision] = useState(0);
  const pendingFramingRef = useRef<Map<string, number>>(new Map());

  // Framing stays in localStorage for the demo only. Live reads the Supabase
  // value through an in-memory mirror so the reveal stage stays synchronous.
  useLayoutEffect(() => {
    setFramingMode(mode);
  }, [mode]);

  const runCloud = useCallback(
    (
      operation: PromiseLike<{ error: { message: string } | null }>,
      onSettled?: () => void,
    ) => {
      if (mode !== 'live') return;
      setSyncStatus('syncing');
      void Promise.resolve(operation)
        .then(({ error }) => {
          if (error) {
            console.warn('[Infricar] cloud write failed', error.message);
            setSyncStatus('offline');
          } else {
            setSyncStatus('synced');
          }
        })
        .catch((error: unknown) => {
          console.warn('[Infricar] cloud write failed', error);
          setSyncStatus('offline');
        })
        .finally(() => onSettled?.());
    },
    [mode],
  );

  const refreshGarage = useCallback(
    async (initial = false) => {
      if (mode !== 'live' || !supabase || !user) {
        if (initial) setLoading(false);
        return;
      }
      if (navigator.onLine === false) {
        setSyncStatus('offline');
      } else if (!initial) {
        setSyncStatus('syncing');
      }

      try {
        const [vehiclesRes, maintenanceRes, fuelRes, tripsRes] = await Promise.all([
          supabase.from('vehicles').select('*').order('created_at', { ascending: true }),
          supabase.from('maintenance_logs').select('*').order('date', { ascending: false }),
          supabase.from('fuel_logs').select('*').order('date', { ascending: false }),
          supabase.from('trip_logs').select('*').order('start_time', { ascending: false }),
        ]);

        const failure =
          vehiclesRes.error ?? maintenanceRes.error ?? fuelRes.error ?? tripsRes.error ?? null;
        if (failure) {
          // Keep the last good garage on screen instead of wiping it during a
          // transient network or RLS failure.
          console.warn('[Infricar] garage refresh failed', failure.message);
          setSyncStatus('offline');
          return;
        }

        const remoteVehicles = (vehiclesRes.data ?? []) as Vehicle[];
        for (const vehicle of remoteVehicles) {
          if (
            vehicle.photo_framing &&
            !pendingFramingRef.current.has(vehicle.id)
          ) {
            hydrateFraming(vehicle.id, vehicle.photo_framing);
          }
        }

        const vehicles = remoteVehicles.map((vehicle) => {
          const path = vehicle.photo_path || storagePathFromUrl(vehicle.photo_url);
          // Rows saved before the purchase baseline existed start at the
          // current odometer rather than 0, so they do not look over-driven.
          const purchaseMileage = Number(vehicle.purchase_mileage ?? vehicle.current_mileage);
          return {
            ...vehicle,
            photo_framing: pendingFramingRef.current.has(vehicle.id)
              ? readFraming(vehicle.id)
              : vehicle.photo_framing ?? null,
            photo_path: path,
            photo_url: resolveVehiclePhotoUrl(path || vehicle.photo_url),
            applied_parts: Array.isArray(vehicle.applied_parts) ? vehicle.applied_parts : [],
            purchase_mileage: purchaseMileage,
            current_estimated_value: estimateValue({ ...vehicle, purchase_mileage: purchaseMileage }),
          };
        });

        setGarage({
          vehicles,
          maintenance: (maintenanceRes.data ?? []) as MaintenanceLog[],
          fuel: (fuelRes.data ?? []) as FuelLog[],
          trips: (tripsRes.data ?? []) as TripLog[],
        });
        setActiveVehicleId((current) =>
          current && vehicles.some((vehicle) => vehicle.id === current)
            ? current
            : vehicles[0]?.id ?? null,
        );
        setSyncRevision((revision) => revision + 1);
        setSyncStatus('synced');
      } catch (error) {
        console.warn('[Infricar] garage refresh failed', error);
        setSyncStatus('offline');
      } finally {
        if (initial) setLoading(false);
      }
    },
    [mode, user?.id],
  );

  /* Demo: restore the photo saved on this device. */
  useEffect(() => {
    if (mode !== 'demo') return;
    let cancelled = false;
    const sync = () => {
      void loadAllDemoPhotos().then((photos) => {
        if (cancelled || !Object.keys(photos).length) return;
        setGarage((current) => ({
          ...current,
          vehicles: current.vehicles.map((vehicle) =>
            photos[vehicle.id] && photos[vehicle.id] !== vehicle.photo_url
              ? { ...vehicle, photo_url: photos[vehicle.id] }
              : vehicle,
          ),
        }));
      });
    };
    sync();
    window.addEventListener(DEMO_PHOTO_EVENT, sync);
    return () => {
      cancelled = true;
      window.removeEventListener(DEMO_PHOTO_EVENT, sync);
    };
  }, [mode]);

  /* Hydrate live garage from cache + Supabase. */
  useEffect(() => {
    if (mode !== 'live') return;
    if (!user) {
      setGarage(emptyGarage());
      setActiveVehicleId(null);
      setLoading(false);
      setSyncStatus('offline');
      return;
    }

    const cached = readCachedGarage(user.id);
    const cachedVehicles = cached.vehicles.map((vehicle) => ({
      ...vehicle,
      photo_framing: null,
    }));
    setGarage({ ...cached, vehicles: cachedVehicles });
    setActiveVehicleId((current) => current ?? cachedVehicles[0]?.id ?? null);

    if (!supabase) {
      setLoading(false);
      setSyncStatus('offline');
      return;
    }

    void refreshGarage(true);
  }, [mode, refreshGarage, user?.id]);

  /* Persist live state locally so the cockpit is instant on next open. */
  useEffect(() => {
    if (mode !== 'live' || !user || loading) return;
    // Framing is intentionally omitted: localStorage is the demo fallback only.
    window.localStorage.setItem(
      cacheKey(user.id),
      JSON.stringify({
        ...garage,
        vehicles: garage.vehicles.map((vehicle) => ({ ...vehicle, photo_framing: null })),
      }),
    );
  }, [garage, mode, user, loading]);

  /* Realtime: any row this user can read nudges a debounced full refresh. */
  useEffect(() => {
    if (mode !== 'live' || !supabase || !user) return;
    const client = supabase;
    let timer: number | undefined;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void refreshGarage(), 400);
    };
    const channel = client
      .channel(`carvia-garage-${user.id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'maintenance_logs' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'fuel_logs' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_logs' }, schedule)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicle_documents' }, schedule)
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[Infricar] realtime unavailable; focus refresh remains active.');
        }
      });
    return () => {
      window.clearTimeout(timer);
      void client.removeChannel(channel);
    };
  }, [mode, refreshGarage, user?.id]);

  /* Focus, tab-visible and reconnect fallbacks keep two devices converged. */
  useEffect(() => {
    if (mode !== 'live' || !supabase || !user) return;
    let last = 0;
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - last < 8_000) return;
      last = now;
      void refreshGarage();
    };
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const onOffline = () => {
      last = 0;
      setSyncStatus('offline');
    };
    window.addEventListener('focus', refresh);
    window.addEventListener('online', refresh);
    window.addEventListener('offline', onOffline);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('online', refresh);
      window.removeEventListener('offline', onOffline);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [mode, refreshGarage, user?.id]);

  /* Live framing writes go to vehicles.photo_framing, debounced so dragging
     a slider does not issue one request per pixel. */
  useEffect(() => {
    if (mode !== 'live' || !supabase || !user) return;
    const client = supabase;
    const timers = new Map<string, number>();
    const onFraming = (event: Event) => {
      const detail = (
        event as CustomEvent<{ vehicleId?: string; framing?: PhotoFraming; source?: string }>
      ).detail;
      if (!detail?.vehicleId || detail.source === 'cloud') return;
      const vehicleId = detail.vehicleId;
      const framing = detail.framing ?? readFraming(vehicleId);
      pendingFramingRef.current.set(
        vehicleId,
        (pendingFramingRef.current.get(vehicleId) ?? 0) + 1,
      );
      setGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) =>
          vehicle.id === vehicleId ? { ...vehicle, photo_framing: framing } : vehicle,
        ),
      }));
      window.clearTimeout(timers.get(vehicleId));
      timers.set(
        vehicleId,
        window.setTimeout(() => {
          const version = pendingFramingRef.current.get(vehicleId);
          runCloud(
            client
              .from('vehicles')
              .update({ photo_framing: readFraming(vehicleId) })
              .eq('id', vehicleId),
            () => {
              if (pendingFramingRef.current.get(vehicleId) === version) {
                pendingFramingRef.current.delete(vehicleId);
              }
            },
          );
          timers.delete(vehicleId);
        }, 450),
      );
    };
    window.addEventListener(FRAMING_EVENT, onFraming);
    return () => {
      window.removeEventListener(FRAMING_EVENT, onFraming);
      for (const [vehicleId, timer] of timers) {
        window.clearTimeout(timer);
        pendingFramingRef.current.delete(vehicleId);
      }
      pendingFramingRef.current.clear();
    };
  }, [mode, runCloud, user?.id]);

  const updateGarage = useCallback((updater: (current: GarageState) => GarageState) => {
    setGarage((current) => updater(current));
  }, []);

  const maintenanceFor = useCallback(
    (vehicleId: string) => garage.maintenance.filter((log) => log.vehicle_id === vehicleId),
    [garage.maintenance],
  );
  const fuelFor = useCallback(
    (vehicleId: string) => garage.fuel.filter((log) => log.vehicle_id === vehicleId),
    [garage.fuel],
  );
  const tripsFor = useCallback(
    (vehicleId: string) => garage.trips.filter((trip) => trip.vehicle_id === vehicleId),
    [garage.trips],
  );

  const addVehicle = useCallback(
    (input: NewVehicleInput): ActionResult & { vehicle?: Vehicle } => {
      if (garage.vehicles.length >= entitlements.maxVehicles) {
        return {
          ok: false,
          code: 'FREE_LIMIT',
          error: 'The Free plan holds one vehicle. Upgrade to Pro for an unlimited garage.',
        };
      }
      const id = uuid();
      const base: Vehicle = {
        ...input,
        // The local catalog uses readable slugs; cloud catalog rows use UUIDs.
        // The FK is optional, so live vehicles store null instead of a bad id.
        catalog_id: mode === 'live' ? null : input.catalog_id,
        id,
        user_id: user?.id ?? 'demo-user',
        // No invented defaults: an unset purchase mileage starts at today's
        // odometer, and an unset price stays unset (0) for the UI to prompt.
        purchase_mileage: input.purchase_mileage ?? input.current_mileage,
        purchase_price: Number.isFinite(input.purchase_price) ? input.purchase_price : 0,
        current_estimated_value: 0,
        applied_parts: [],
        photo_path: null,
        photo_framing: DEFAULT_FRAMING,
        created_at: new Date().toISOString(),
      };
      const vehicle: Vehicle = {
        ...base,
        current_estimated_value: estimateValue(base),
      };
      updateGarage((current) => ({ ...current, vehicles: [...current.vehicles, vehicle] }));
      setActiveVehicleId(id);
      if (mode === 'live' && supabase) {
        runCloud(supabase.from('vehicles').insert(vehicle));
      }
      return { ok: true, vehicle };
    },
    [entitlements.maxVehicles, garage.vehicles.length, mode, runCloud, updateGarage, user],
  );

  const setActiveVehicle = useCallback((id: string) => {
    setActiveVehicleId(id);
  }, []);

  const persistVehicle = useCallback(
    (vehicle: Vehicle) => {
      if (mode !== 'live' || !supabase) return;
      runCloud(
        supabase
          .from('vehicles')
          .update({
            engine: vehicle.engine,
            current_mileage: vehicle.current_mileage,
            purchase_mileage: vehicle.purchase_mileage,
            purchase_price: vehicle.purchase_price,
            current_estimated_value: vehicle.current_estimated_value,
            generation: vehicle.generation ?? null,
            paint_color: vehicle.paint_color,
            paint_finish: vehicle.paint_finish,
            applied_parts: vehicle.applied_parts,
          })
          .eq('id', vehicle.id),
      );
    },
    [mode, runCloud],
  );

  const persistPhoto = useCallback(
    (vehicleId: string, url: string, path: string | null) => {
      if (mode !== 'live' || !supabase) return;
      runCloud(
        supabase
          .from('vehicles')
          .update({ photo_url: url, photo_path: path })
          .eq('id', vehicleId),
      );
    },
    [mode, runCloud],
  );

  const updateVehicleMileage = useCallback(
    (vehicleId: string, mileage: number) => {
      updateGarage((current) => {
        const vehicles = current.vehicles.map((vehicle) => {
          if (vehicle.id !== vehicleId) return vehicle;
          const next = withValue(vehicle, mileage);
          persistVehicle(next);
          return next;
        });
        return { ...current, vehicles };
      });
    },
    [persistVehicle, updateGarage],
  );

  const updateVehicleDetails = useCallback(
    (vehicleId: string, details: VehicleDetailsInput): ActionResult => {
      const engine = details.engine.trim();
      if (!engine) return { ok: false, error: 'Enter the engine for this car.' };
      if (!Number.isFinite(details.current_mileage) || details.current_mileage < 0) {
        return { ok: false, error: 'Enter a valid odometer reading.' };
      }
      if (
        !Number.isFinite(details.purchase_mileage) ||
        details.purchase_mileage < 0 ||
        details.purchase_mileage > details.current_mileage
      ) {
        return { ok: false, error: 'Mileage at purchase cannot exceed the current odometer.' };
      }
      if (!Number.isFinite(details.purchase_price) || details.purchase_price < 0) {
        return { ok: false, error: 'Enter a purchase price, or leave it empty.' };
      }

      updateGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) => {
          if (vehicle.id !== vehicleId) return vehicle;
          const next: Vehicle = {
            ...vehicle,
            engine,
            current_mileage: Math.round(details.current_mileage),
            purchase_mileage: Math.round(details.purchase_mileage),
            purchase_price: Math.round(details.purchase_price),
          };
          const priced = { ...next, current_estimated_value: estimateValue(next) };
          persistVehicle(priced);
          return priced;
        }),
      }));
      return { ok: true };
    },
    [persistVehicle, updateGarage],
  );

  const setVehiclePhoto = useCallback(
    (vehicleId: string, url: string, path?: string | null) => {
      if (mode === 'demo' && !url) void clearDemoPhoto(vehicleId);
      const nextPath = path ?? storagePathFromUrl(url);
      persistPhoto(vehicleId, url, nextPath);
      updateGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) => {
          if (vehicle.id !== vehicleId) return vehicle;
          return { ...vehicle, photo_url: url, photo_path: nextPath };
        }),
      }));
    },
    [mode, persistPhoto, updateGarage],
  );

  const resetVehiclePhoto = useCallback(
    (vehicleId: string) => {
      const seeded = mode === 'demo' ? demoGarage().vehicles : [];
      const seedUrl = seeded.find((vehicle) => vehicle.id === vehicleId)?.photo_url ?? '';
      // Drop the local photo first, then show the seeded studio photo again.
      if (mode === 'demo') void clearDemoPhoto(vehicleId);
      persistPhoto(vehicleId, seedUrl, null);
      updateGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) =>
          vehicle.id === vehicleId
            ? { ...vehicle, photo_url: seedUrl, photo_path: null }
            : vehicle,
        ),
      }));
    },
    [mode, persistPhoto, updateGarage],
  );

  const deleteVehicle = useCallback(
    (vehicleId: string) => {
      updateGarage((current) => {
        const vehicles = current.vehicles.filter((vehicle) => vehicle.id !== vehicleId);
        setActiveVehicleId((active) =>
          active === vehicleId ? vehicles[0]?.id ?? null : active,
        );
        return {
          vehicles,
          maintenance: current.maintenance.filter((log) => log.vehicle_id !== vehicleId),
          fuel: current.fuel.filter((log) => log.vehicle_id !== vehicleId),
          trips: current.trips.filter((trip) => trip.vehicle_id !== vehicleId),
        };
      });
      if (mode === 'live' && supabase) {
        void (async () => {
          if (user) await removeVehicleStorage(user.id, vehicleId);
          runCloud(supabase.from('vehicles').delete().eq('id', vehicleId));
        })();
      }
    },
    [mode, runCloud, updateGarage, user],
  );

  const addMaintenance = useCallback(
    (vehicleId: string, input: MaintenanceInput): ActionResult => {
      const vehicle = garage.vehicles.find((entry) => entry.id === vehicleId);
      if (!vehicle) return { ok: false, code: 'NOT_FOUND', error: 'Vehicle not found.' };
      const rule = ruleFor(input.service_type);
      const schedule = buildMaintenanceSchedule(rule, input.mileage_at_service, input.date);
      const log: MaintenanceLog = {
        id: uuid(),
        vehicle_id: vehicleId,
        service_type: input.service_type,
        cost: input.cost,
        mileage_at_service: input.mileage_at_service,
        date: input.date,
        next_due_mileage: schedule.next_due_mileage,
        next_due_date: schedule.next_due_date,
        notes: input.notes,
      };

      updateGarage((current) => ({
        ...current,
        maintenance: [log, ...current.maintenance],
        vehicles: current.vehicles.map((entry) => {
          if (entry.id !== vehicleId) return entry;
          const next = withValue(entry, Math.max(entry.current_mileage, input.mileage_at_service));
          persistVehicle(next);
          return next;
        }),
      }));

      if (mode === 'live' && supabase) {
        runCloud(supabase.from('maintenance_logs').insert(log));
      }
      return { ok: true };
    },
    [garage.vehicles, mode, persistVehicle, runCloud, updateGarage],
  );

  const addFuelLog = useCallback(
    (vehicleId: string, input: FuelInput): ActionResult => {
      const vehicle = garage.vehicles.find((entry) => entry.id === vehicleId);
      if (!vehicle) return { ok: false, code: 'NOT_FOUND', error: 'Vehicle not found.' };
      const round2 = (value: number) => Math.round(value * 100) / 100;
      const round3 = (value: number) => Math.round(value * 1000) / 1000;
      const paid = Number.isFinite(input.total_cost) ? Number(input.total_cost) : null;
      const log: FuelLog = {
        id: uuid(),
        vehicle_id: vehicleId,
        liters: round2(input.liters),
        price_per_liter: round3(input.price_per_liter),
        // The amount at the till is authoritative when the driver entered it.
        total_cost: paid != null && paid > 0 ? round2(paid) : round2(input.liters * input.price_per_liter),
        mileage: input.mileage,
        station_name: input.station_name,
        station_key: input.station_key ?? null,
        fuel_type: input.fuel_type ?? null,
        location_coords: input.location_coords,
        is_full_tank: input.is_full_tank,
        date: input.date,
        logged_at: input.logged_at ?? new Date().toISOString(),
      };

      updateGarage((current) => ({
        ...current,
        fuel: [log, ...current.fuel],
        vehicles: current.vehicles.map((entry) => {
          if (entry.id !== vehicleId) return entry;
          const next = withValue(entry, Math.max(entry.current_mileage, input.mileage));
          persistVehicle(next);
          return next;
        }),
      }));

      if (mode === 'live' && supabase) {
        runCloud(supabase.from('fuel_logs').insert(log));
      }
      return { ok: true };
    },
    [garage.vehicles, mode, persistVehicle, runCloud, updateGarage],
  );

  const confirmTrip = useCallback(
    (tripId: string): ActionResult => {
      const trip = garage.trips.find((entry) => entry.id === tripId);
      if (!trip) return { ok: false, code: 'NOT_FOUND', error: 'Trip not found.' };

      updateGarage((current) => ({
        ...current,
        trips: current.trips.map((entry) =>
          entry.id === tripId ? { ...entry, status: 'confirmed' } : entry,
        ),
        vehicles: current.vehicles.map((entry) => {
          if (entry.id !== trip.vehicle_id) return entry;
          const next = withValue(entry, entry.current_mileage + trip.detected_distance_km);
          persistVehicle(next);
          return next;
        }),
      }));

      if (mode === 'live' && supabase) {
        runCloud(supabase.from('trip_logs').update({ status: 'confirmed' }).eq('id', tripId));
      }
      return { ok: true };
    },
    [garage.trips, mode, persistVehicle, runCloud, updateGarage],
  );

  const dismissTrip = useCallback(
    (tripId: string) => {
      updateGarage((current) => ({
        ...current,
        trips: current.trips.map((trip) =>
          trip.id === tripId ? { ...trip, status: 'dismissed' } : trip,
        ),
      }));
      if (mode === 'live' && supabase) {
        runCloud(supabase.from('trip_logs').update({ status: 'dismissed' }).eq('id', tripId));
      }
    },
    [mode, runCloud, updateGarage],
  );

  const registerDetectedTrip = useCallback(
    (vehicleId: string, distanceKm: number): ActionResult => {
      if (!isPremium) {
        return {
          ok: false,
          code: 'FREE_LIMIT',
          error: 'Automatic trip detection is a Pro capability.',
        };
      }
      const trip: TripLog = {
        id: uuid(),
        vehicle_id: vehicleId,
        start_time: new Date(Date.now() - 30 * 60_000).toISOString(),
        end_time: new Date().toISOString(),
        detected_distance_km: Math.round(distanceKm * 10) / 10,
        status: 'pending_confirmation',
      };
      updateGarage((current) => ({ ...current, trips: [trip, ...current.trips] }));
      if (mode === 'live' && supabase) {
        runCloud(supabase.from('trip_logs').insert(trip));
      }
      return { ok: true };
    },
    [isPremium, mode, runCloud, updateGarage],
  );

  const togglePart = useCallback(
    (vehicleId: string, part: TuningPart): ActionResult => {
      if (!isPremium && part.category !== 'wheels') {
        return {
          ok: false,
          code: 'FREE_LIMIT',
          error: 'Body, aero, exhaust and suspension parts are Pro.',
        };
      }
      updateGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) => {
          if (vehicle.id !== vehicleId) return vehicle;
          const equipped = vehicle.applied_parts.some((entry) => entry.part_id === part.id);
          const others = vehicle.applied_parts.filter(
            (entry) => entry.category !== part.category,
          );
          const applied: AppliedPart = {
            part_id: part.id,
            category: part.category,
            name: part.name,
            price: part.price,
            mesh_3d_identifier: part.mesh_3d_identifier,
            installed_at: isoDate(),
          };
          const next = {
            ...vehicle,
            applied_parts: equipped
              ? vehicle.applied_parts.filter((entry) => entry.part_id !== part.id)
              : [...others, applied],
          };
          persistVehicle(next);
          return next;
        }),
      }));
      return { ok: true };
    },
    [isPremium, persistVehicle, updateGarage],
  );

  const clearParts = useCallback(
    (vehicleId: string) => {
      updateGarage((current) => ({
        ...current,
        vehicles: current.vehicles.map((vehicle) => {
          if (vehicle.id !== vehicleId) return vehicle;
          const next = { ...vehicle, applied_parts: [] };
          persistVehicle(next);
          return next;
        }),
      }));
    },
    [persistVehicle, updateGarage],
  );

  const upgradeLocally = useCallback(async () => {
    if (mode === 'demo') {
      setPreviewTier('premium');
      return { ok: true };
    }
    if (!auth.canSelfActivate) {
      return {
        ok: false,
        message:
          'Pro is activated by the billing webhook in production. Connect Stripe to complete checkout.',
      };
    }
    await auth.setSubscription('premium');
    return { ok: true };
  }, [auth, mode, setPreviewTier]);

  const activeVehicle = useMemo(
    () => garage.vehicles.find((vehicle) => vehicle.id === activeVehicleId) ?? garage.vehicles[0] ?? null,
    [activeVehicleId, garage.vehicles],
  );

  const value = useMemo<GarageContextValue>(
    () => ({
      mode,
      tier,
      isPremium,
      entitlements,
      setPreviewTier,
      loading,
      syncStatus,
      syncRevision,
      garage,
      activeVehicle,
      activeVehicleId: activeVehicle?.id ?? null,
      setActiveVehicle,
      addVehicle,
      updateVehicleMileage,
      updateVehicleDetails,
      setVehiclePhoto,
      resetVehiclePhoto,
      deleteVehicle,
      addMaintenance,
      addFuelLog,
      confirmTrip,
      dismissTrip,
      registerDetectedTrip,
      togglePart,
      clearParts,
      maintenanceFor,
      fuelFor,
      tripsFor,
      upgradeLocally,
      allParts: TUNING_PARTS,
    }),
    [
      mode,
      tier,
      isPremium,
      entitlements,
      setPreviewTier,
      loading,
      syncStatus,
      syncRevision,
      garage,
      activeVehicle,
      setActiveVehicle,
      addVehicle,
      updateVehicleMileage,
      updateVehicleDetails,
      setVehiclePhoto,
      resetVehiclePhoto,
      deleteVehicle,
      addMaintenance,
      addFuelLog,
      confirmTrip,
      dismissTrip,
      registerDetectedTrip,
      togglePart,
      clearParts,
      maintenanceFor,
      fuelFor,
      tripsFor,
      upgradeLocally,
    ],
  );

  return <GarageContext.Provider value={value}>{children}</GarageContext.Provider>;
}

export function useGarage() {
  const context = useContext(GarageContext);
  if (!context) throw new Error('useGarage must be used inside <GarageProvider>');
  return context;
}
