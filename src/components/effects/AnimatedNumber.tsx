import { motion } from 'framer-motion';

interface AnimatedNumberProps {
  value: number;
  format?: (value: number) => string;
  className?: string;
}

/**
 * A calm numeric readout. The value is rendered immediately; only a very quiet
 * fade keeps tab changes from snapping. No count-up, no rolling digits.
 */
export function AnimatedNumber({ value, format, className }: AnimatedNumberProps) {
  const display = format
    ? format(value)
    : value.toLocaleString('en-GB', {
        maximumFractionDigits: 0,
      });

  return (
    <motion.span
      className={className}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.24, ease: 'easeOut' }}
    >
      {display}
    </motion.span>
  );
}
