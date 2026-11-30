import { formatEuroCents } from '@/lib/utils';

/**
 * Currency with the integer and decimal cents on separate typographic scales.
 * The euro glyph stays attached to the integer at its normal baseline.
 */
export function Money({ value, className }: { value: number; className?: string }) {
  const formatted = formatEuroCents(value);
  const dot = formatted.lastIndexOf('.');

  if (dot === -1) {
    return <span className={className}>{formatted}</span>;
  }

  return (
    <span className={className}>
      {formatted.slice(0, dot)}.
      <span className="num-cents">{formatted.slice(dot + 1)}</span>
    </span>
  );
}
