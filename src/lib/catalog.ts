import catalogData from './catalog-data.json';
import type { BodyStyle, TuningPart, VehicleCatalogEntry } from './types';

/**
 * Reference catalog shared by every account. These rows mirror
 * `public.vehicle_catalog` in the Supabase migrations and are always readable.
 * Make -> Model -> Generation -> Engine cascades are derived from this single
 * dataset (the SQL seed is generated from the same JSON).
 */
export const VEHICLE_CATALOG = catalogData as VehicleCatalogEntry[];

export const CUSTOM_MAKE = 'Custom / Any Other Car';

export const BODY_STYLES: { id: BodyStyle; label: string }[] = [
  { id: 'sedan', label: 'Sedan' },
  { id: 'hatchback', label: 'Hatchback' },
  { id: 'coupe', label: 'Coupé' },
  { id: 'suv', label: 'SUV' },
  { id: 'wagon', label: 'Wagon / Estate' },
  { id: 'convertible', label: 'Convertible' },
  { id: 'pickup', label: 'Pickup' },
];


const part = (p: Omit<TuningPart, 'affiliate_url'>): TuningPart => ({
  ...p,
  affiliate_url: `https://parts.infricar.app/affiliate/${p.id}?utm_source=carvia&utm_medium=studio`,
});

/**
 * Parts are matched on make + model + production year. `All` in
 * compatible_model means every model of that make.
 */
export const TUNING_PARTS: TuningPart[] = [
  // Wheels
  part({ id: 'part-oz-ultraleggera-a3', name: 'OZ Racing Ultraleggera 19"', category: 'wheels', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2013, compatible_year_end: 2026, price: 1480, supplier_name: 'OZ Racing', mesh_3d_identifier: 'wheel-forged-5spoke' }),
  part({ id: 'part-audi-sport-cast-a3', name: 'Audi Sport Cast 19"', category: 'wheels', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2021, compatible_year_end: 2026, price: 1150, supplier_name: 'Audi Genuine Accessories', mesh_3d_identifier: 'wheel-mesh-titanium' }),
  part({ id: 'part-bbs-chr-golf', name: 'BBS CH-R 19"', category: 'wheels', compatible_make: 'Volkswagen', compatible_model: 'Golf', compatible_year_start: 2020, compatible_year_end: 2026, price: 1690, supplier_name: 'BBS', mesh_3d_identifier: 'wheel-forged-5spoke' }),
  part({ id: 'part-hre-ff11-bmw', name: 'HRE FF11 20"', category: 'wheels', compatible_make: 'BMW', compatible_model: '320d', compatible_year_start: 2019, compatible_year_end: 2026, price: 2350, supplier_name: 'HRE Performance Wheels', mesh_3d_identifier: 'wheel-mesh-titanium' }),
  part({ id: 'part-vossen-hf5-formentor', name: 'Vossen HF-5 21"', category: 'wheels', compatible_make: 'CUPRA', compatible_model: 'Formentor', compatible_year_start: 2021, compatible_year_end: 2026, price: 2790, supplier_name: 'Vossen Wheels', mesh_3d_identifier: 'wheel-aero-disc' }),
  part({ id: 'part-seat-fr-leon', name: 'SEAT FR Performance 18"', category: 'wheels', compatible_make: 'SEAT', compatible_model: 'Leon', compatible_year_start: 2020, compatible_year_end: 2026, price: 980, supplier_name: 'SEAT Sport', mesh_3d_identifier: 'wheel-mesh-titanium' }),
  part({ id: 'part-amg-mercedes', name: 'AMG Multi-Spoke 19"', category: 'wheels', compatible_make: 'Mercedes-Benz', compatible_model: 'All', compatible_year_start: 2019, compatible_year_end: 2026, price: 1890, supplier_name: 'Mercedes-AMG', mesh_3d_identifier: 'wheel-forged-5spoke' }),
  part({ id: 'part-vw-estoril', name: 'Volkswagen Estoril 19"', category: 'wheels', compatible_make: 'Volkswagen', compatible_model: 'All', compatible_year_start: 2019, compatible_year_end: 2026, price: 1320, supplier_name: 'Volkswagen R', mesh_3d_identifier: 'wheel-mesh-titanium' }),

  // Spoilers
  part({ id: 'part-duckspoiler-a3', name: 'Carbon Ducktail Spoiler', category: 'spoiler', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2021, compatible_year_end: 2026, price: 420, supplier_name: 'Maxton Design', mesh_3d_identifier: 'spoiler-ducktail' }),
  part({ id: 'part-mperf-bmw', name: 'M Performance Rear Lip', category: 'spoiler', compatible_make: 'BMW', compatible_model: '320d', compatible_year_start: 2019, compatible_year_end: 2026, price: 560, supplier_name: 'BMW M Performance', mesh_3d_identifier: 'spoiler-ducktail' }),
  part({ id: 'part-swanneck-formentor', name: 'Swan-Neck Rear Wing', category: 'spoiler', compatible_make: 'CUPRA', compatible_model: 'Formentor', compatible_year_start: 2021, compatible_year_end: 2026, price: 890, supplier_name: 'Prior Design', mesh_3d_identifier: 'spoiler-swan-neck' }),
  part({ id: 'part-golf-clubsport-spoiler', name: 'Clubsport Roof Spoiler', category: 'spoiler', compatible_make: 'Volkswagen', compatible_model: 'Golf', compatible_year_start: 2020, compatible_year_end: 2026, price: 390, supplier_name: 'Volkswagen R', mesh_3d_identifier: 'spoiler-roof' }),
  part({ id: 'part-leon-roof-spoiler', name: 'FR Roof Spoiler Extension', category: 'spoiler', compatible_make: 'SEAT', compatible_model: 'Leon', compatible_year_start: 2020, compatible_year_end: 2026, price: 310, supplier_name: 'SEAT Sport', mesh_3d_identifier: 'spoiler-roof' }),

  // Exhaust
  part({ id: 'part-akrapovic-a3', name: 'Akrapovič Evolution Line', category: 'exhaust', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2013, compatible_year_end: 2026, price: 2190, supplier_name: 'Akrapovič', mesh_3d_identifier: 'exhaust-quad-titanium' }),
  part({ id: 'part-milltek-golf', name: 'Milltek Cat-Back System', category: 'exhaust', compatible_make: 'Volkswagen', compatible_model: 'Golf', compatible_year_start: 2020, compatible_year_end: 2026, price: 1290, supplier_name: 'Milltek Sport', mesh_3d_identifier: 'exhaust-dual-carbon' }),
  part({ id: 'part-remus-bmw', name: 'Remus Quad Sport Exhaust', category: 'exhaust', compatible_make: 'BMW', compatible_model: '320d', compatible_year_start: 2019, compatible_year_end: 2026, price: 1750, supplier_name: 'Remus', mesh_3d_identifier: 'exhaust-quad-titanium' }),
  part({ id: 'part-leon-cupra-exhaust', name: 'CUPRA Quad Titanium Tips', category: 'exhaust', compatible_make: 'SEAT', compatible_model: 'Leon', compatible_year_start: 2020, compatible_year_end: 2026, price: 1090, supplier_name: 'CUPRA Racing', mesh_3d_identifier: 'exhaust-dual-carbon' }),

  // Suspension
  part({ id: 'part-kw-v3-a3', name: 'KW Variant 3 Coilover', category: 'suspension', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2013, compatible_year_end: 2026, price: 1990, supplier_name: 'KW Suspensions', mesh_3d_identifier: 'suspension-coilover-street' }),
  part({ id: 'part-hr-leon', name: 'H&R Street Performance', category: 'suspension', compatible_make: 'SEAT', compatible_model: 'Leon', compatible_year_start: 2020, compatible_year_end: 2026, price: 1190, supplier_name: 'H&R Spezialfedern', mesh_3d_identifier: 'suspension-coilover-street' }),
  part({ id: 'part-bilstein-b16-bmw', name: 'Bilstein B16 PSS10', category: 'suspension', compatible_make: 'BMW', compatible_model: '320d', compatible_year_start: 2019, compatible_year_end: 2026, price: 2190, supplier_name: 'Bilstein', mesh_3d_identifier: 'suspension-coilover-track' }),
  part({ id: 'part-eibach-golf', name: 'Eibach Pro-Street-S', category: 'suspension', compatible_make: 'Volkswagen', compatible_model: 'Golf', compatible_year_start: 2020, compatible_year_end: 2026, price: 1090, supplier_name: 'Eibach', mesh_3d_identifier: 'suspension-coilover-street' }),

  // Bodykits
  part({ id: 'part-maxton-a3-kit', name: 'Maxton Carbon Aero Kit', category: 'bodykit', compatible_make: 'Audi', compatible_model: 'A3 Sedan', compatible_year_start: 2021, compatible_year_end: 2026, price: 690, supplier_name: 'Maxton Design', mesh_3d_identifier: 'bodykit-carbon-lip' }),
  part({ id: 'part-prior-bmw-wide', name: 'Prior Widebody Aero Kit', category: 'bodykit', compatible_make: 'BMW', compatible_model: '320d', compatible_year_start: 2019, compatible_year_end: 2026, price: 3900, supplier_name: 'Prior Design', mesh_3d_identifier: 'bodykit-wide-arch' }),
  part({ id: 'part-leon-aero-kit', name: 'CUPRA Aero Splitter Kit', category: 'bodykit', compatible_make: 'SEAT', compatible_model: 'Leon', compatible_year_start: 2020, compatible_year_end: 2026, price: 620, supplier_name: 'CUPRA Racing', mesh_3d_identifier: 'bodykit-carbon-lip' }),
  part({ id: 'part-formentor-diffuser', name: 'Carbon Diffuser & Skirts', category: 'bodykit', compatible_make: 'CUPRA', compatible_model: 'Formentor', compatible_year_start: 2021, compatible_year_end: 2026, price: 1250, supplier_name: 'Maxton Design', mesh_3d_identifier: 'bodykit-diffuser' }),
];

export const PAINT_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Mythos Black', hex: '#0C0D10' },
  { name: 'Daytona Grey', hex: '#4A4E55' },
  { name: 'Glacier White', hex: '#E8EAED' },
  { name: 'Navarra Blue', hex: '#1D3B66' },
  { name: 'Desire Red', hex: '#8E1722' },
  { name: 'Tango Red', hex: '#B01B25' },
  { name: 'Python Green', hex: '#3F5A2A' },
  { name: 'Nardo Grey', hex: '#8A8F94' },
  { name: 'Kyalami Green', hex: '#6E9F2E' },
  { name: 'Sakhir Orange', hex: '#B4471F' },
];

export const MAKES = Array.from(new Set(VEHICLE_CATALOG.map((entry) => entry.make))).sort();

export const modelsForMake = (make: string) =>
  Array.from(
    new Set(
      VEHICLE_CATALOG.filter((entry) => entry.make === make).map((entry) => entry.model),
    ),
  ).sort();

export interface GenerationOption {
  id: string;
  label: string;
  yearStart: number;
  yearEnd: number;
}

export const generationsForModel = (make: string, model: string): GenerationOption[] => {
  const rows = VEHICLE_CATALOG.filter((entry) => entry.make === make && entry.model === model);
  const map = new Map<string, GenerationOption>();
  for (const row of rows) {
    const label = row.generation?.trim() || `${row.year_start}-${row.year_end}`;
    const existing = map.get(label);
    if (existing) {
      existing.yearStart = Math.min(existing.yearStart, row.year_start);
      existing.yearEnd = Math.max(existing.yearEnd, row.year_end);
    } else {
      map.set(label, {
        id: label,
        label,
        yearStart: row.year_start,
        yearEnd: row.year_end,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => b.yearEnd - a.yearEnd);
};

export const yearsForGeneration = (
  make: string,
  model: string,
  generation: string,
) => {
  const rows = VEHICLE_CATALOG.filter(
    (entry) =>
      entry.make === make &&
      entry.model === model &&
      (entry.generation?.trim() || `${entry.year_start}-${entry.year_end}`) === generation,
  );
  if (!rows.length) return [];
  const start = Math.min(...rows.map((row) => row.year_start));
  const end = Math.max(...rows.map((row) => row.year_end));
  const years: number[] = [];
  for (let year = end; year >= start; year -= 1) years.push(year);
  return years;
};

export const yearsForModel = (make: string, model: string) => {
  const rows = VEHICLE_CATALOG.filter((entry) => entry.make === make && entry.model === model);
  if (!rows.length) return [];
  const start = Math.min(...rows.map((r) => r.year_start));
  const end = Math.max(...rows.map((r) => r.year_end));
  const years: number[] = [];
  for (let year = end; year >= start; year -= 1) years.push(year);
  return years;
};

export const enginesFor = (make: string, model: string, year: number) =>
  VEHICLE_CATALOG.filter(
    (entry) =>
      entry.make === make &&
      entry.model === model &&
      year >= entry.year_start &&
      year <= entry.year_end,
  );

export const enginesForGeneration = (
  make: string,
  model: string,
  generation: string,
  year: number,
) =>
  VEHICLE_CATALOG.filter(
    (entry) =>
      entry.make === make &&
      entry.model === model &&
      (entry.generation?.trim() || `${entry.year_start}-${entry.year_end}`) === generation &&
      year >= entry.year_start &&
      year <= entry.year_end,
  );

export const catalogEntry = (make: string, model: string, year: number, engine: string) =>
  VEHICLE_CATALOG.find(
    (entry) =>
      entry.make === make &&
      entry.model === model &&
      entry.engine === engine &&
      year >= entry.year_start &&
      year <= entry.year_end,
  ) ?? null;

export function compatibleParts(
  parts: TuningPart[],
  vehicle: { make: string; model: string; year: number } | null,
) {
  if (!vehicle) return [];
  return parts.filter(
    (part) =>
      part.compatible_make === vehicle.make &&
      (part.compatible_model === vehicle.model || part.compatible_model === 'All') &&
      vehicle.year >= part.compatible_year_start &&
      vehicle.year <= part.compatible_year_end,
  );
}
