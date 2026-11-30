import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

const HIGHLIGHTS = [
  {
    title: 'Depreciation calibrated',
    description: 'Purchase price, mileage and €/km rate produce a live valuation from day one.',
  },
  {
    title: 'Predictive intervals',
    description: 'Oil, filters, brakes, timing and inspection tracked from your first odometer entry.',
  },
  {
    title: 'Your body, your build',
    description: 'Upload one real photo and the studio garage frames it with live telemetry.',
  },
];

export function EmptyGarage({ onAddVehicle }: { onAddVehicle: () => void }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-2xl border border-white/[0.06] bg-[#0F1116] p-6 sm:p-10"
    >
      <div className="max-w-2xl">
        <p className="text-[12px] text-[#949BA8]">Your garage starts empty</p>
        <h2 className="mt-3 font-display text-3xl font-medium leading-[1.04] tracking-[-0.03em] text-porcelain sm:text-4xl">
          Add your first vehicle.
          <br />
          <span className="metal-text">The cockpit calibrates around it.</span>
        </h2>
        <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-[#949BA8]">
          No pre-filled cars, no sample mileage. Pick your make, model, year and engine. Infricar
          derives the body style, the depreciation curve and the exact tuning catalog for that car.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Button size="lg" onClick={onAddVehicle}>
            Add your first vehicle
            <ArrowRight className="h-4 w-4" />
          </Button>
          <Link
            to="/demo"
            className="focus-ring text-[12.5px] text-[#949BA8] transition-colors hover:text-[#ECEEF2]"
          >
            Explore the demo instead
          </Link>
        </div>

        <div className="mt-9 grid gap-5 border-t border-white/[0.06] pt-6 sm:grid-cols-3">
          {HIGHLIGHTS.map((item) => (
            <div key={item.title}>
              <p className="text-[12px] font-medium text-[#ECEEF2]">{item.title}</p>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-[#68707E]">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
