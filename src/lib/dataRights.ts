import { readConsent } from './consent';
import { loadCloudDocuments, loadDocuments } from './documents';
import type { GarageState, Profile } from './types';

export interface GdprArchive {
  format: 'carvia.gdpr-export.v1';
  generated_at: string;
  account: Record<string, unknown> | null;
  consent: Record<string, unknown> | null;
  vehicles: Array<Record<string, unknown>>;
}

/**
 * A single structured archive for Article 20 portability. It covers the profile,
 * every vehicle with its fuel, maintenance and trip history, document metadata,
 * and the local consent record. Files themselves stay in the vault, where the
 * owner can download or delete them separately.
 */
export async function buildGdprExport({
  profile,
  garage,
  mode,
}: {
  profile: Profile | null;
  garage: GarageState;
  mode: 'demo' | 'live';
}): Promise<GdprArchive> {
  const consent = readConsent();
  const vehicles = await Promise.all(
    garage.vehicles.map(async (vehicle) => ({
      ...vehicle,
      maintenance: garage.maintenance.filter((log) => log.vehicle_id === vehicle.id),
      fuel: garage.fuel.filter((log) => log.vehicle_id === vehicle.id),
      trips: garage.trips.filter((trip) => trip.vehicle_id === vehicle.id),
      documents:
        mode === 'live'
          ? await loadCloudDocuments(vehicle.id)
          : loadDocuments(vehicle.id, mode),
    })),
  );

  return {
    format: 'carvia.gdpr-export.v1',
    generated_at: new Date().toISOString(),
    account: profile
      ? {
          id: profile.id,
          email: profile.email,
          subscription_tier: profile.subscription_tier,
          accepted_terms_at: profile.accepted_terms_at,
          cookie_preferences: profile.cookie_preferences,
          push_token_present: Boolean(profile.fcm_token),
          created_at: profile.created_at,
        }
      : null,
    consent: consent ? { ...consent } : null,
    vehicles,
  };
}

export function downloadGdprExport(archive: GdprArchive) {
  const blob = new Blob([JSON.stringify(archive, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const day = archive.generated_at.slice(0, 10);
  const name = `carvia-data-export-${day}.json`;
  anchor.href = url;
  anchor.download = name;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return name;
}
