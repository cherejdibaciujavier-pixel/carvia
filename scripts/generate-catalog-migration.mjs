import fs from 'node:fs';
import path from 'node:path';

const rows = JSON.parse(fs.readFileSync('src/lib/catalog-data.json', 'utf8'));

const quote = (value) => `'${String(value).replace(/'/g, "''")}'`;

const values = rows
  .map(
    (row) =>
      `  (${quote(row.make)}, ${quote(row.model)}, ${quote(row.generation)}, ` +
      `${row.year_start}, ${row.year_end}, ${quote(row.engine)}, ${quote(row.body_style)}, ` +
      `${Number(row.base_depreciation_rate_per_km).toFixed(4)})`,
  )
  .join(',\n');

const sql = `-- ---------------------------------------------------------------------------
-- CarVia 003 — expanded global vehicle catalog (generated)
-- Source: src/lib/catalog-data.json
-- Regenerate: node scripts/generate-catalog-migration.mjs
-- ${rows.length} make/model/generation/engine combinations across ${new Set(rows.map((row) => row.make)).size} manufacturers.
-- ---------------------------------------------------------------------------

insert into public.vehicle_catalog
  (make, model, generation, year_start, year_end, engine, body_style,
   base_depreciation_rate_per_km)
values
${values}
on conflict (make, model, year_start, year_end, engine) do update
  set generation = excluded.generation,
      body_style = excluded.body_style,
      base_depreciation_rate_per_km = excluded.base_depreciation_rate_per_km;

-- Any catalog row that predates the generation column but is no longer seeded
-- keeps a sensible label instead of an empty string.
update public.vehicle_catalog
set generation = year_start::text || '-' || year_end::text
where generation = '';
`;

fs.mkdirSync('supabase/migrations', { recursive: true });
fs.writeFileSync('supabase/migrations/003_expanded_vehicle_catalog.sql', sql);
console.log(`wrote 003_expanded_vehicle_catalog.sql (${rows.length} rows)`);
