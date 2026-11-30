import {
  Bell,
  Check,
  Cookie,
  ExternalLink,
  Globe,
  KeyRound,
  LogOut,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AmbientVideo } from '@/components/effects/AmbientVideo';
import { DataRightsCard } from '@/components/account/DataRightsCard';
import { AccessCodeForm } from '@/components/billing/AccessCodeForm';
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher';
import { useI18n } from '@/i18n';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/components/ui/toast';
import { useAmbientVideos } from '@/lib/ambientVideos';
import { DEFAULT_CONSENT, readConsent, writeConsent } from '@/lib/consent';
import { hasPurchasePrice } from '@/lib/depreciation';
import { enablePushNotifications, pushGranted, pushSupported, syncPushToken } from '@/lib/notifications';
import { useAuth, useGarage } from '@/lib/store';
import type { CookiePreferences, Vehicle } from '@/lib/types';
import { formatDate, formatEuro, formatKm } from '@/lib/utils';

interface AccountTabProps {
  onAddVehicle: () => void;
  onUpgrade: () => void;
}

export function AccountTab({ onAddVehicle, onUpgrade }: AccountTabProps) {
  const { user, profile, signOut, updateCookiePreferences, setFcmToken, localAuth } = useAuth();
  const {
    garage,
    activeVehicle,
    setActiveVehicle,
    deleteVehicle,
    isPremium,
    tier,
    mode,
  } = useGarage();
  const { toast } = useToast();
  const { t, locale, vehicleCount, serviceLabel } = useI18n();
  const navigate = useNavigate();
  const { enabled: ambientEnabled, setEnabled: setAmbientEnabled, reducedMotion } = useAmbientVideos();

  const [prefs, setPrefs] = useState<CookiePreferences>(() => readConsent() ?? DEFAULT_CONSENT);
  const [deleteTarget, setDeleteTarget] = useState<Vehicle | null>(null);
  const [pushEnabled, setPushEnabled] = useState(
    () => pushGranted() || Boolean(profile?.fcm_token),
  );
  const [pushPending, setPushPending] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(() => pushGranted());

  useEffect(() => {
    if (profile?.cookie_preferences) setPrefs(profile.cookie_preferences);
  }, [profile?.cookie_preferences]);

  // Permission granted earlier on this device: keep the token fresh and leave
  // the switch visibly on, since the browser will not ask again.
  useEffect(() => {
    const granted = pushGranted();
    setPermissionGranted(granted);
    setPushEnabled(granted || Boolean(profile?.fcm_token));
  }, [profile?.fcm_token]);

  useEffect(() => {
    if (!permissionGranted || !user) return;
    let cancelled = false;
    void syncPushToken().then(async (token) => {
      if (cancelled || !token || token === profile?.fcm_token) return;
      await setFcmToken(token);
    });
    return () => {
      cancelled = true;
    };
  }, [permissionGranted, profile?.fcm_token, setFcmToken, user]);

  const savePreferences = async () => {
    const saved = writeConsent({
      necessary: true,
      analytics: prefs.analytics,
      marketing: prefs.marketing,
    });
    setPrefs(saved);
    if (user) await updateCookiePreferences(saved);
    toast({ title: 'Cookie preferences saved', tone: 'success' });
  };

  const togglePush = async (next: boolean) => {
    // Once the browser has granted permission these alerts stay on: the token is
    // refreshed silently and the switch cannot be turned off again.
    if (permissionGranted) {
      setPushEnabled(true);
      return;
    }
    if (!next) {
      setPushEnabled(false);
      await setFcmToken(null);
      toast({ title: 'Device alerts disabled', tone: 'info' });
      return;
    }
    setPushPending(true);
    const result = await enablePushNotifications();
    setPushPending(false);
    setPushEnabled(result.ok);
    if (result.ok) setPermissionGranted(pushGranted());
    if (result.token) await setFcmToken(result.token);
    toast({
      title: result.ok ? 'Alerts enabled' : 'Alerts unavailable',
      description: result.message,
      tone: result.ok ? 'success' : 'warning',
    });
  };

  const removeVehicle = () => {
    if (!deleteTarget) return;
    deleteVehicle(deleteTarget.id);
    toast({
      title: 'Vehicle removed',
      description: `${deleteTarget.make} ${deleteTarget.model} and its logs were deleted.`,
      tone: 'info',
    });
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <AmbientVideo
          src="/media/higgsfield/carbon-card.mp4"
          poster="/media/higgsfield/carbon-card-poster.jpg"
          opacity={0.42}
          scrim="left"
        />
        <div className="relative flex flex-col gap-7 p-6 md:flex-row md:items-end md:justify-between md:p-8">
          <div className="min-w-0 max-w-xl">
            <p className="text-[12px] text-[#949BA8]">Infricar Plan</p>
            <h1 className="mt-2 font-display text-2xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-3xl">
              {mode === 'demo' ? 'Demo explorer' : isPremium ? t.plan.pro : t.plan.free}
            </h1>
            <p className="mt-2 truncate text-[12.5px] text-[#949BA8]">
              {mode === 'demo' ? 'Sample garage, isolated from production data' : user?.email ?? profile?.email ?? 'Signed in'}
            </p>
            {mode === 'live' ? (
              <p className="mt-1 text-[11.5px] text-[#68707E]">
                Member since {formatDate(profile?.created_at)} · Terms accepted{' '}
                {formatDate(profile?.accepted_terms_at)}
              </p>
            ) : (
              <p className="mt-1 text-[11.5px] text-[#68707E]">
                Create a free account and your own garage starts empty.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {mode === 'demo' ? (
              <Button size="sm" onClick={() => navigate('/auth?mode=signup')}>
                Create free account
              </Button>
            ) : (
              <>
                {!isPremium ? (
                  <Button size="sm" onClick={onUpgrade}>
                    {t.actions.goPro}
                  </Button>
                ) : (
                  <span className="text-[11.5px] text-[#949BA8]">Pro active</span>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await signOut();
                    navigate('/');
                  }}
                >
                  <LogOut className="h-3.5 w-3.5" />
                  {t.actions.signOut}
                </Button>
              </>
            )}
          </div>
        </div>
      </section>

      {localAuth ? (
        <p className="border-l border-white/15 pl-4 text-[11.5px] leading-[1.65] text-[#68707E]">
          Supabase is not configured in this environment, so this account is stored on this device
          only. Add the Supabase keys to enable cloud auth, sync and RLS.
        </p>
      ) : null}

      <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Globe className="h-4 w-4 text-[#68707E]" />
            <div>
              <h2 className="text-[12.5px] text-porcelain">{t.language.label}</h2>
              <p className="mt-0.5 text-[11.5px] text-[#68707E]">
                {locale.toUpperCase()} · {t.tagline}
              </p>
            </div>
          </div>
          <LanguageSwitcher />
        </div>
      </section>

      {mode === 'live' ? (
        <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6">
          <div className="flex items-center gap-2.5">
            <KeyRound className="h-4 w-4 text-[#68707E]" />
            <div>
              <h2 className="text-[12.5px] text-porcelain">Access code</h2>
              <p className="mt-0.5 text-[11.5px] text-[#68707E]">
                Lifetime Pro for founding members. Verified on the server.
              </p>
            </div>
          </div>
          <AccessCodeForm className="mt-4 border-t border-white/[0.06] pt-4" />
        </section>
      ) : null}

      <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
          <div>
            <h2 className="text-[12px] text-[#949BA8]">Garage</h2>
            <p className="mt-1 text-[11.5px] text-[#68707E]">
              {vehicleCount(garage.vehicles.length)}
              {mode === 'demo'
                ? ' · preview garage'
                : tier === 'free'
                  ? ' · free tier limit 1'
                  : ' · unlimited'}
            </p>
          </div>
          <Button size="sm" variant="secondary" onClick={onAddVehicle}>
            <Plus className="h-3.5 w-3.5" />
            Add
          </Button>
        </div>

        {garage.vehicles.length ? (
          <div className="divide-y divide-white/[0.06]">
            {garage.vehicles.map((vehicle) => {
              const active = vehicle.id === activeVehicle?.id;
              return (
                <div key={vehicle.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p
                        translate="no"
                        className="truncate text-[12.5px] font-medium text-porcelain"
                      >
                        {vehicle.make} {vehicle.model}
                      </p>
                      {active ? <span className="text-[11px] text-[#68707E]">Active</span> : null}
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#68707E]">
                      {vehicle.year} · {vehicle.engine} · {formatKm(vehicle.current_mileage)} ·{' '}
                      {hasPurchasePrice(vehicle)
                        ? `${formatEuro(vehicle.current_estimated_value)} est. value`
                        : '—'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {!active ? (
                      <Button size="sm" variant="secondary" onClick={() => setActiveVehicle(vehicle.id)}>
                        Set active
                      </Button>
                    ) : (
                      <span className="flex items-center gap-1 text-[11.5px] text-[#949BA8]">
                        <Check className="h-3 w-3" /> In cockpit
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${vehicle.make} ${vehicle.model}`}
                      onClick={() => setDeleteTarget(vehicle)}
                      className="focus-ring rounded-full p-2 text-[#68707E] transition-colors hover:bg-telemetry-crimson/10 hover:text-telemetry-crimson"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="px-6 py-8 text-center">
            <p className="text-[12px] text-[#68707E]">No vehicles yet. Add one to start the cockpit.</p>
            <Button size="sm" className="mt-3" onClick={onAddVehicle}>
              <Plus className="h-3.5 w-3.5" />
              Add your first vehicle
            </Button>
          </div>
        )}
      </section>

      <div className="grid gap-8 border-t border-white/[0.06] pt-8 lg:grid-cols-2 lg:gap-10">
        <section>
          <h2 className="text-[12px] text-[#949BA8]">Notifications</h2>
          <div className="mt-4 flex items-start justify-between gap-4 border-t border-white/[0.06] pt-4">
            <div className="flex items-start gap-2.5">
              <Bell className="mt-0.5 h-4 w-4 shrink-0 text-[#68707E]" />
              <div>
                <p className="text-[12.5px] text-porcelain">Service and trip alerts</p>
                <p className="mt-1 text-[11.5px] text-[#68707E]">
                  Deadlines and detected journeys, on this device.
                </p>
              </div>
            </div>
            <Switch
              checked={permissionGranted ? true : pushEnabled}
              disabled={pushPending || !pushSupported || permissionGranted}
              onCheckedChange={(next) => void togglePush(next)}
              label="Push notifications"
            />
          </div>
          <p className="mt-4 text-[11.5px] leading-[1.65] text-[#68707E]">
            {permissionGranted
              ? 'Permission granted on this device, so service and trip alerts stay on and the token is refreshed automatically.'
              : 'Background push uses Firebase Cloud Messaging when the keys are present. Otherwise alerts stay in the cockpit.'}
          </p>
          {profile?.fcm_token ? (
            <p className="mt-2 truncate text-[10.5px] text-[#68707E]">
              FCM · {profile.fcm_token.slice(0, 36)}...
            </p>
          ) : null}
        </section>

        <section className="lg:border-l lg:border-white/[0.06] lg:pl-10">
          <h2 className="text-[12px] text-[#949BA8]">Motion</h2>
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-white/[0.06] pt-4">
            <div>
              <p className="text-[12.5px] text-porcelain">Ambient videos</p>
              <p className="mt-1 text-[11.5px] text-[#68707E]">
                Studio clips in each tab header. Saved on this device.
              </p>
            </div>
            <Switch
              checked={ambientEnabled}
              onCheckedChange={setAmbientEnabled}
              label="Ambient videos"
            />
          </div>
          <p className="mt-4 text-[11.5px] leading-[1.65] text-[#68707E]">
            {reducedMotion
              ? 'Your system asks for reduced motion, so posters stay still.'
              : 'Only the active tab loads its clip. Posters replace video when this is off.'}
          </p>
        </section>
      </div>

      <section className="rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6">
        <div className="flex items-center gap-2.5">
          <Cookie className="h-4 w-4 text-[#68707E]" />
          <div>
            <h2 className="text-[12.5px] text-porcelain">Cookie preferences</h2>
            <p className="mt-0.5 text-[11.5px] text-[#68707E]">GDPR · granular consent</p>
          </div>
        </div>

        <div className="mt-4 space-y-4 border-t border-white/[0.06] pt-4">
          {[
            {
              key: 'necessary' as const,
              title: 'Necessary',
              description: 'Session, security and cockpit state',
              disabled: true,
            },
            {
              key: 'analytics' as const,
              title: 'Analytics',
              description: 'Anonymous product usage insights',
              disabled: false,
            },
            {
              key: 'marketing' as const,
              title: 'Affiliate and marketing',
              description: '30-day tuning and insurance attribution',
              disabled: false,
            },
          ].map((row) => (
            <div key={row.key} className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11.5px] text-porcelain">{row.title}</p>
                <p className="text-[11.5px] text-[#68707E]">{row.description}</p>
              </div>
              <Switch
                checked={row.key === 'necessary' ? true : prefs[row.key]}
                disabled={row.disabled}
                onCheckedChange={(next) => setPrefs((current) => ({ ...current, [row.key]: next }))}
                label={row.title}
              />
            </div>
          ))}
        </div>
        <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={savePreferences}>
          Save preferences
        </Button>
      </section>

      <DataRightsCard />

      <section className="border-t border-white/[0.06] pt-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#68707E]" />
          <h2 className="text-[12px] text-[#949BA8]">Legal</h2>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
          {[
            { label: 'Legal Notice', to: '/legal-notice' },
            { label: 'Terms of Service', to: '/terms' },
            { label: 'Privacy Policy', to: '/privacy' },
            { label: 'Cookie Policy', to: '/cookies' },
            { label: 'Withdraw from contract here', to: '/withdraw' },
          ].map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="flex items-center gap-1 text-[11.5px] text-[#949BA8] transition-colors hover:text-porcelain"
            >
              {link.label}
              <ExternalLink className="h-2.5 w-2.5" />
            </Link>
          ))}
        </div>
        <p className="mt-3 text-[11.5px] leading-[1.65] text-[#68707E]">
          Infricar stores vehicle telemetry, service logs and fuel records to provide the cockpit. Use
          Privacy and Data Rights above to export or erase your data at any time.
        </p>
      </section>

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(next) => !next && setDeleteTarget(null)}
        title="Remove this vehicle?"
        description={
          deleteTarget
            ? `${deleteTarget.make} ${deleteTarget.model} and every maintenance, fuel and trip log attached to it will be deleted. This cannot be undone.`
            : undefined
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Keep vehicle
            </Button>
            <Button variant="danger" onClick={removeVehicle}>
              Delete permanently
            </Button>
          </>
        }
      >
        <p className="text-[11.5px] leading-relaxed text-[#68707E]">
          The reference catalog and your tuning configuration for this car stay available if you add
          the vehicle again.
        </p>
      </Dialog>
    </div>
  );
}
