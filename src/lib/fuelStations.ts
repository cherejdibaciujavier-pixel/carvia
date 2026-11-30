import { haversineKm, type Coords } from './fuel';
import { supabase } from './supabase';

export type FuelType = 'diesel' | 'petrol95' | 'petrol98' | 'lpg';

export const FUEL_TYPES: FuelType[] = ['diesel', 'petrol95', 'petrol98', 'lpg'];

/** Nearby stations are always limited to five kilometres. */
export const NEARBY_RADIUS_KM = 5;

/** Where a per-litre figure came from, shown next to it in the picker. */
export type PriceSource = 'live' | 'community' | 'average';

export interface NearbyStation {
  /** Stable id across providers: `es:<IDEESS>` or `osm:node/<id>`. */
  key: string;
  name: string;
  brand: string;
  address: string;
  distanceKm: number;
  coords: Coords;
  price: number | null;
  priceSource: PriceSource | null;
  updatedAt: string | null;
}

export interface NearbyResult {
  stations: NearbyStation[];
  provider: 'ministry' | 'osm' | 'none';
}

/**
 * Last-resort estimate when neither the ministry feed nor a community entry
 * knows the price. Clearly labelled as an average in the UI, never as live.
 */
export const REGIONAL_AVERAGE_EUR: Record<FuelType, number> = {
  diesel: 1.55,
  petrol95: 1.62,
  petrol98: 1.74,
  lpg: 0.98,
};

/** Best guess from the engine badge, so the pump price matches the fuel. */
export function fuelTypeFromEngine(engine: string): FuelType {
  const value = engine.toLowerCase();
  if (/lpg|glp|autogas|gpl/.test(value)) return 'lpg';
  if (/diesel|tdi|hdi|dci|cdi|d-?4d|bluehdi|turbodiesel/.test(value)) return 'diesel';
  if (/98/.test(value)) return 'petrol98';
  return 'petrol95';
}

const MINISTRY_URL =
  'https://sedeaplicaciones.minetur.gob.es/ServiciosRESTCarburantes/PreciosCarburantes/EstacionesTerrestres/';

const OVERPASS_ENDPOINT = 'https://overpass-api.de/api/interpreter';

const MINISTRY_PRICE_FIELD: Record<FuelType, string[]> = {
  diesel: ['Precio Gasoleo A', 'Precio Gasóleo A'],
  petrol95: ['Precio Gasolina 95 E5'],
  petrol98: ['Precio Gasolina 98 E5'],
  lpg: [
    // The feed renamed this field; keep the older labels as fallbacks.
    'Precio Gases licuados del petróleo',
    'Precio Gas Licuado del Petróleo (GLP)',
    'Precio Gas Licuado del Petroleo (GLP)',
  ],
};

const round3 = (value: number) => Math.round(value * 1000) / 1000;

const parseDecimal = (raw: string | undefined | null) => {
  if (!raw) return null;
  const value = Number.parseFloat(raw.replace(',', '.'));
  return Number.isFinite(value) && value > 0 ? round3(value) : null;
};

export type GeoFailure = 'denied' | 'unavailable' | 'timeout' | 'unsupported';

/**
 * One-shot GPS read. A refusal is not an error state for the refuel flow: the
 * dialog falls back to a typed station name.
 */
export function requestCoords(timeoutMs = 10_000) {
  return new Promise<{ coords: Coords | null; failure: GeoFailure | null }>((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({ coords: null, failure: 'unsupported' });
      return;
    }
    let settled = false;
    const finish = (coords: Coords | null, failure: GeoFailure | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve({ coords, failure });
    };
    const timer = window.setTimeout(() => finish(null, 'timeout'), timeoutMs);

    navigator.geolocation.getCurrentPosition(
      (position) =>
        finish(
          { lat: position.coords.latitude, lng: position.coords.longitude },
          null,
        ),
      (error) =>
        finish(
          null,
          error.code === error.PERMISSION_DENIED
            ? 'denied'
            : error.code === error.TIMEOUT
              ? 'timeout'
              : 'unavailable',
        ),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 60_000 },
    );
  });
}

const COUNTRY_CACHE_KEY = 'infricar.geo.country.v1';

/** Reverse-geocode once per ~1 km cell so the country does not refetch. */
async function resolveCountry(coords: Coords): Promise<string | null> {
  const cell = `${coords.lat.toFixed(2)},${coords.lng.toFixed(2)}`;
  try {
    const cached = JSON.parse(window.sessionStorage.getItem(COUNTRY_CACHE_KEY) ?? '{}') as Record<
      string,
      string
    >;
    if (cached[cell]) return cached[cell];
  } catch {
    /* private mode: fall through to the network */
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6_000);
    const url =
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=3` +
      `&lat=${coords.lat}&lon=${coords.lng}&accept-language=en`;
    const response = await fetch(url, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!response.ok) return null;
    const payload = (await response.json()) as { address?: { country_code?: string } };
    const code = payload.address?.country_code?.toLowerCase() ?? null;
    if (code) {
      try {
        const cached = JSON.parse(
          window.sessionStorage.getItem(COUNTRY_CACHE_KEY) ?? '{}',
        ) as Record<string, string>;
        cached[cell] = code;
        window.sessionStorage.setItem(COUNTRY_CACHE_KEY, JSON.stringify(cached));
      } catch {
        /* ignore quota errors */
      }
    }
    return code;
  } catch {
    return null;
  }
}

/** Official Spanish ministry feed, filtered to the 5 km radius client-side. */
async function fetchMinistryStations(
  coords: Coords,
  fuelType: FuelType,
): Promise<NearbyStation[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(MINISTRY_URL, { signal: controller.signal });
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      ListaEESSPrecio?: Record<string, string>[];
    };
    const rows = payload.ListaEESSPrecio ?? [];
    const fields = MINISTRY_PRICE_FIELD[fuelType];
    const stations: NearbyStation[] = [];

    for (const row of rows) {
      const lat = parseDecimal(row.Latitud);
      const lng = parseDecimal(row['Longitud (WGS84)']);
      if (lat == null || lng == null) continue;
      const stationCoords = { lat, lng };
      const distanceKm = haversineKm(coords, stationCoords);
      if (!Number.isFinite(distanceKm) || distanceKm > NEARBY_RADIUS_KM) continue;

      const rawPrice = fields.map((field) => row[field]).find((value) => Boolean(value));
      const price = parseDecimal(rawPrice);
      const brand = (row.Rótulo ?? row.Rotulo ?? '').trim();
      const address = [row.Dirección ?? row.Direccion, row.Municipio, row['C.P.']]
        .filter(Boolean)
        .join(', ');

      stations.push({
        key: `es:${row.IDEESS ?? `${lat},${lng}`}`,
        name: brand || address || 'Fuel station',
        brand: brand || 'Independent',
        address,
        distanceKm: Math.round(distanceKm * 100) / 100,
        coords: stationCoords,
        price,
        priceSource: price ? 'live' : null,
        updatedAt: null,
      });
    }

    return stations.sort((a, b) => a.distanceKm - b.distanceKm);
  } catch {
    return [];
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchOsmStations(coords: Coords): Promise<NearbyStation[]> {
  const radiusM = NEARBY_RADIUS_KM * 1000;
  const query =
    `[out:json][timeout:20];` +
    `node(around:${radiusM},${coords.lat},${coords.lng})["amenity"="fuel"];` +
    `out body 80;`;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 20_000);
    const response = await fetch(OVERPASS_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `data=${encodeURIComponent(query)}`,
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      elements?: { id: number; lat: number; lon: number; tags?: Record<string, string> }[];
    };
    return (payload.elements ?? [])
      .map((element) => {
        const stationCoords = { lat: element.lat, lng: element.lon };
        const tags = element.tags ?? {};
        const brand = (tags.brand ?? tags.operator ?? '').trim();
        const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
        const address = [street, tags['addr:city'], tags['addr:postcode']]
          .filter(Boolean)
          .join(', ');
        return {
          key: `osm:node/${element.id}`,
          name: (tags.name ?? brand ?? 'Fuel station').trim(),
          brand: brand || 'Independent',
          address,
          distanceKm: Math.round(haversineKm(coords, stationCoords) * 100) / 100,
          coords: stationCoords,
          price: null,
          priceSource: null,
          updatedAt: null,
        } satisfies NearbyStation;
      })
      .filter((station) => station.distanceKm <= NEARBY_RADIUS_KM)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  } catch {
    return [];
  }
}

interface CommunityRow {
  station_key: string;
  price_per_liter: number | string;
  updated_at: string | null;
}

/**
 * Community prices for the surrounding box. A recorded price wins; otherwise
 * the mean of the box is used so the pump field is never empty.
 */
async function attachCommunityPrices(
  stations: NearbyStation[],
  fuelType: FuelType,
  coords: Coords,
): Promise<NearbyStation[]> {
  if (!stations.length) return stations;
  if (!supabase) {
    return stations.map((station) => ({
      ...station,
      price: station.price ?? REGIONAL_AVERAGE_EUR[fuelType],
      priceSource: station.price ? station.priceSource : 'average',
    }));
  }

  const pad = 0.06;
  const { data, error } = await supabase
    .from('fuel_station_prices')
    .select('station_key, price_per_liter, updated_at, lat, lng')
    .eq('fuel_type', fuelType)
    .gte('lat', coords.lat - pad)
    .lte('lat', coords.lat + pad)
    .gte('lng', coords.lng - pad)
    .lte('lng', coords.lng + pad)
    .limit(500);

  if (error) {
    console.warn('[Infricar] station prices unavailable', error.message);
  }

  const rows = (data ?? []) as unknown as CommunityRow[];
  const byKey = new Map<string, CommunityRow>();
  for (const row of rows) byKey.set(row.station_key, row);

  const numeric = rows
    .map((row) => Number(row.price_per_liter))
    .filter((value) => Number.isFinite(value) && value > 0);
  const boxAverage = numeric.length
    ? round3(numeric.reduce((sum, value) => sum + value, 0) / numeric.length)
    : REGIONAL_AVERAGE_EUR[fuelType];

  return stations.map((station) => {
    if (station.price) return station;
    const community = byKey.get(station.key);
    const communityPrice = community ? Number(community.price_per_liter) : NaN;
    if (Number.isFinite(communityPrice) && communityPrice > 0) {
      return {
        ...station,
        price: round3(communityPrice),
        priceSource: 'community' as const,
        updatedAt: community?.updated_at ?? null,
      };
    }
    return { ...station, price: boxAverage, priceSource: 'average' as const, updatedAt: null };
  });
}

export async function loadNearbyStations(
  coords: Coords,
  fuelType: FuelType,
): Promise<NearbyResult> {
  const country = await resolveCountry(coords);

  if (country === 'es') {
    const live = await fetchMinistryStations(coords, fuelType);
    if (live.length) return { stations: live, provider: 'ministry' };
  }

  const osm = await fetchOsmStations(coords);
  if (!osm.length) return { stations: [], provider: 'none' };
  return { stations: await attachCommunityPrices(osm, fuelType, coords), provider: 'osm' };
}

/**
 * Stores the price this driver just paid so the next nearby lookup for the same
 * station starts from a real figure instead of an average.
 */
export async function reportStationPrice(
  station: NearbyStation,
  fuelType: FuelType,
  pricePerLiter: number,
  userId: string | null,
): Promise<void> {
  if (!supabase || !userId) return;
  if (!Number.isFinite(pricePerLiter) || pricePerLiter <= 0) return;
  const { error } = await supabase.from('fuel_station_prices').upsert(
    {
      station_key: station.key,
      name: station.name,
      brand: station.brand,
      fuel_type: fuelType,
      price_per_liter: round3(pricePerLiter),
      lat: station.coords.lat,
      lng: station.coords.lng,
      reported_by: userId,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'station_key,fuel_type' },
  );
  if (error) console.warn('[Infricar] station price share skipped', error.message);
}
