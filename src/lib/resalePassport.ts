import { estimateValue, hasPurchasePrice, valueRetention } from './depreciation';
import type { FuelLog, MaintenanceLog, Vehicle } from './types';
import { formatDate, formatEuro, formatKm } from './utils';

interface PassportInput {
  vehicle: Vehicle;
  maintenance: MaintenanceLog[];
  fuel: FuelLog[];
  privacy?: boolean;
}

const entities: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

const esc = (value: unknown) =>
  String(value ?? '').replace(/[&<>"']/g, (character) => entities[character] ?? character);

function serviceRows(maintenance: MaintenanceLog[], privacy: boolean) {
  return [...maintenance]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(
      (log) => `<tr>
        <td>${esc(formatDate(log.date))}</td>
        <td>${esc(log.service_type)}</td>
        <td class="num">${esc(formatKm(log.mileage_at_service))}</td>
        <td class="num">${privacy ? '•••' : esc(formatEuro(log.cost))}</td>
        <td class="notes">${privacy ? 'Private note' : esc(log.notes || '-')}</td>
      </tr>`,
    )
    .join('');
}

/**
 * A standalone, print-ready A4 passport. Browser "Save as PDF" produces the
 * executive export without shipping a heavyweight PDF dependency.
 */
export function buildResalePassportHtml({
  vehicle,
  maintenance,
  fuel,
  privacy = false,
}: PassportInput) {
  const value = estimateValue(vehicle);
  const retention = valueRetention(vehicle);
  const hasPrice = hasPurchasePrice(vehicle);
  const photo = vehicle.photo_url
    ? new URL(vehicle.photo_url, window.location.href).href
    : '';
  const services = [...maintenance].sort((a, b) => a.date.localeCompare(b.date));
  const totalService = services.reduce((sum, log) => sum + log.cost, 0);
  const totalFuel = fuel.reduce((sum, log) => sum + log.total_cost, 0);
  const totalLiters = fuel.reduce((sum, log) => sum + log.liters, 0);
  const reference = vehicle.id.replace(/[^a-z0-9]/gi, '').slice(-8).toUpperCase();
  const lastService = services[services.length - 1];

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Infricar Resale Passport: ${esc(vehicle.make)} ${esc(vehicle.model)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    color: #111116;
    background: #ffffff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .sheet { width: 100%; max-width: 182mm; margin: 0 auto; }
  .masthead { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 1.5px solid #111116; padding-bottom: 10px; }
  .brand { font-size: 17px; letter-spacing: .32em; font-weight: 700; }
  .brand span { color: #0e7490; }
  .kicker { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 8.5px; letter-spacing: .24em; text-transform: uppercase; color: #6b7280; margin-top: 4px; }
  .ref { text-align: right; font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 9px; color: #6b7280; line-height: 1.6; }
  .hero { display: grid; grid-template-columns: 1.15fr .85fr; gap: 14px; margin-top: 18px; }
  .photo { height: 62mm; border-radius: 12px; overflow: hidden; background: #0b0b10; }
  .photo img { width: 100%; height: 100%; object-fit: cover; }
  .identity h1 { margin: 0; font-size: 26px; line-height: 1.02; letter-spacing: -.03em; }
  .identity h1 span { color: #52525b; font-weight: 400; }
  .identity .meta { margin: 6px 0 0; font-size: 10.5px; color: #52525b; }
  .value { margin-top: 14px; display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .value div { border: 1px solid #e4e4e7; border-radius: 9px; padding: 8px 10px; }
  .value p { margin: 0; }
  .value .label { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 7.5px; letter-spacing: .16em; text-transform: uppercase; color: #71717a; }
  .value .figure { margin-top: 3px; font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 14px; font-weight: 600; letter-spacing: -.02em; font-variant-numeric: tabular-nums lining-nums; }
  .section { margin-top: 18px; page-break-inside: avoid; }
  .section-title { display: flex; align-items: baseline; justify-content: space-between; border-bottom: 1px solid #d4d4d8; padding-bottom: 5px; }
  .section-title h2 { margin: 0; font-size: 9px; letter-spacing: .22em; text-transform: uppercase; color: #3f3f46; }
  .section-title span { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 8px; color: #71717a; }
  .timeline { list-style: none; margin: 9px 0 0; padding: 0; }
  .timeline li { display: grid; grid-template-columns: 20mm 1fr auto; gap: 8px; align-items: baseline; padding: 5px 0; border-bottom: 1px dotted #e4e4e7; font-size: 10px; }
  .timeline li:last-child { border-bottom: 0; }
  .timeline .date { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 8.5px; color: #71717a; }
  .timeline .km { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 9px; font-weight: 500; color: #3f3f46; font-variant-numeric: tabular-nums lining-nums; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 9.5px; }
  th { text-align: left; padding: 5px 6px; background: #f4f4f5; font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 7.5px; letter-spacing: .1em; text-transform: uppercase; color: #52525b; font-weight: 500; }
  td { padding: 5px 6px; border-bottom: 1px solid #ececef; vertical-align: top; }
  td.num { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; white-space: nowrap; font-weight: 500; font-variant-numeric: tabular-nums lining-nums; }
  td.notes { color: #52525b; }
  .summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 9px; }
  .summary div { border: 1px solid #e4e4e7; border-radius: 9px; padding: 8px 10px; }
  .summary .label { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 7.5px; letter-spacing: .14em; text-transform: uppercase; color: #71717a; }
  .summary .figure { margin-top: 2px; font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 12px; font-weight: 500; font-variant-numeric: tabular-nums lining-nums; }
  .footer { margin-top: 20px; border-top: 1px solid #d4d4d8; padding-top: 8px; display: flex; justify-content: space-between; gap: 12px; font-size: 8px; color: #71717a; }
  .privacy { font-family: "Proxima Nova", -apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", sans-serif; font-size: 8px; color: #0e7490; }
</style>
</head>
<body>
  <div class="sheet">
    <header class="masthead">
      <div>
        <div class="brand">CAR<span>VIA</span></div>
        <div class="kicker">Resale Passport · owner-verified record</div>
      </div>
      <div class="ref">
        REF ${esc(reference)}<br />
        Generated ${esc(formatDate(new Date()))}<br />
        ${privacy ? 'Buyer Privacy Mode' : 'Full record'}
      </div>
    </header>

    <section class="hero">
      <div class="photo">${photo ? `<img src="${esc(photo)}" alt="${esc(vehicle.make)} ${esc(vehicle.model)}" />` : ''}</div>
      <div class="identity">
        <h1>${esc(vehicle.make)} <span>${esc(vehicle.model)}</span></h1>
        <p class="meta">${esc(vehicle.year)} · ${esc(vehicle.engine)} · ${esc(vehicle.body_style)} · ${esc(vehicle.paint_finish)}</p>
        <div class="value">
          <div><p class="label">Odometer</p><p class="figure">${esc(formatKm(vehicle.current_mileage))}</p></div>
          <div><p class="label">Est. market value</p><p class="figure">${hasPrice ? esc(formatEuro(value)) : 'Not provided'}</p></div>
          <div><p class="label">Value retained</p><p class="figure">${hasPrice ? `${retention}%` : 'Not provided'}</p></div>
          <div><p class="label">Last service</p><p class="figure">${lastService ? esc(formatDate(lastService.date)) : 'N/A'}</p></div>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="section-title"><h2>Mileage timeline</h2><span>${esc(formatKm(vehicle.purchase_mileage))} → ${esc(formatKm(vehicle.current_mileage))}</span></div>
      <ul class="timeline">
        <li><span class="date">${esc(formatDate(vehicle.created_at))}</span><span>Acquired${privacy || !hasPrice ? '' : ` · ${esc(formatEuro(vehicle.purchase_price))}`}</span><span class="km">${esc(formatKm(vehicle.purchase_mileage))}</span></li>
        ${services
          .map(
            (log) => `<li><span class="date">${esc(formatDate(log.date))}</span><span>${esc(log.service_type)}</span><span class="km">${esc(formatKm(log.mileage_at_service))}</span></li>`,
          )
          .join('')}
        <li><span class="date">${esc(formatDate(new Date()))}</span><span>Current odometer</span><span class="km">${esc(formatKm(vehicle.current_mileage))}</span></li>
      </ul>
    </section>

    <section class="section">
      <div class="section-title"><h2>Service history</h2><span>${services.length} recorded</span></div>
      ${
        services.length
          ? `<table>
              <thead><tr><th>Date</th><th>Service</th><th>Odometer</th><th>Cost</th><th>Notes</th></tr></thead>
              <tbody>${serviceRows(services, privacy)}</tbody>
            </table>`
          : '<p style="font-size:10px;color:#71717a;margin:8px 0 0;">No service records logged yet.</p>'
      }
      <div class="summary">
        <div><p class="label">Fuel records</p><p class="figure">${fuel.length} · ${totalLiters.toFixed(1)} L</p></div>
        <div><p class="label">Fuel spend</p><p class="figure">${privacy ? '•••' : esc(formatEuro(totalFuel))}</p></div>
        <div><p class="label">Service spend</p><p class="figure">${privacy ? '•••' : esc(formatEuro(totalService))}</p></div>
      </div>
      ${privacy ? '<p class="privacy">Buyer Privacy Mode is on: purchase price, costs and private notes are masked.</p>' : ''}
    </section>

    <footer class="footer">
      <span>Generated by Infricar from owner-logged records. Valuation is modelled, not an appraisal.</span>
      <span>infricar.app</span>
    </footer>
  </div>
</body>
</html>`;
}

export function openResalePassportPdf(input: PassportInput) {
  const html = buildResalePassportHtml(input);
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  window.setTimeout(() => {
    try {
      win.print();
    } catch {
      /* the print dialog can be blocked by the host browser */
    }
  }, 500);
  return true;
}
