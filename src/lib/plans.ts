/** The finalized Free-tier feature list, exactly as sold. */
export const FREE_FEATURES = [
  '1 car',
  'Custom photo framing for your car',
  'Scan receipts and car documents',
  'Unlimited fuel and service logs',
  'Service and document reminders, with calendar export',
  'Document vault: up to 3 files (insurance, inspection, registration)',
  'Resale Passport preview (watermarked)',
  'Fuel and service spending, tracked',
] as const;

/** Pro-only additions. Shown beneath "Everything in Free, plus:". */
export const PRO_ONLY_FEATURES = [
  'Unlimited document vault for every invoice, warranty and receipt',
  'Print-ready Resale Passport + privacy mode that hides private prices',
  'Live market value, depreciation outlook and cost per kilometre',
  'Service schedule that adjusts to how you drive',
  'Export all your records as a spreadsheet',
] as const;

export const PRO_FEATURES = ['Unlimited vehicles', ...PRO_ONLY_FEATURES] as const;

export interface MatrixRow {
  feature: string;
  detail: string;
  free: string;
  pro: string;
}

export interface MatrixGroup {
  title: string;
  rows: MatrixRow[];
}

export const COMPARISON_GROUPS: MatrixGroup[] = [
  {
    title: 'Free, forever',
    rows: [
      {
        feature: 'Vehicles',
        detail: 'One car with its full history',
        free: '1 car',
        pro: 'Unlimited',
      },
      {
        feature: 'Photos & framing',
        detail: 'Custom photo framing for your car',
        free: 'Included',
        pro: 'Included',
      },
      {
        feature: 'Receipt & document scanning',
        detail: 'Scan receipts, service invoices and car documents',
        free: 'Unlimited',
        pro: 'Unlimited',
      },
      {
        feature: 'Fuel & service logs',
        detail: 'Your own records, with no paid limit',
        free: 'Unlimited',
        pro: 'Unlimited',
      },
      {
        feature: 'Reminders & calendar',
        detail: 'Service and document reminders, with calendar export',
        free: 'Included',
        pro: 'Included',
      },
      {
        feature: 'Document vault',
        detail: 'Insurance, inspection and registration files',
        free: '3 files',
        pro: 'Unlimited',
      },
      {
        feature: 'Resale Passport',
        detail: 'Live preview with your photo, mileage and service history',
        free: 'Watermarked preview',
        pro: 'Print-ready + privacy mode',
      },
      {
        feature: 'Direct spend',
        detail: 'Fuel and service costs from your own logs',
        free: 'Included',
        pro: 'Included',
      },
    ],
  },
  {
    title: 'Everything in Free, plus',
    rows: [
      {
        feature: 'Unlimited vehicles',
        detail: 'Every car gets its own photo, records, reminders and passport',
        free: 'N/A',
        pro: 'Included',
      },
      {
        feature: 'Unlimited document vault',
        detail: 'Every invoice, warranty and receipt in one place',
        free: 'N/A',
        pro: 'Included',
      },
      {
        feature: 'Print-ready passport & privacy',
        detail: 'Hide private prices and notes before you share or print',
        free: 'N/A',
        pro: 'Included',
      },
      {
        feature: 'Market value & cost per kilometre',
        detail: 'Live value, depreciation outlook and running cost',
        free: 'N/A',
        pro: 'Included',
      },
      {
        feature: 'Service reminders that fit your driving',
        detail: 'Schedule adjusts to how you actually drive',
        free: 'N/A',
        pro: 'Included',
      },
      {
        feature: 'Export your records',
        detail: 'Download every entry as a spreadsheet',
        free: 'N/A',
        pro: 'Included',
      },
    ],
  },
];
