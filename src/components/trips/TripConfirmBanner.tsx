import { motion } from 'framer-motion';
import { Check, MapPin, X } from 'lucide-react';
import { useToast } from '@/components/ui/toast';
import { useGarage } from '@/lib/store';
import type { TripLog } from '@/lib/types';

export function TripConfirmBanner({ trip }: { trip: TripLog }) {
  const { confirmTrip, dismissTrip, activeVehicle } = useGarage();
  const { toast } = useToast();

  const confirm = () => {
    const result = confirmTrip(trip.id);
    if (result.ok) {
      toast({
        title: 'Trip added to odometer',
        description: `+${trip.detected_distance_km.toFixed(1)} km · vehicle value recalculated`,
        tone: 'success',
      });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      className="mb-5 flex justify-end"
    >
      <div className="flex max-w-full items-center gap-2 rounded-full border border-white/[0.06] bg-[#111318]/95 py-1.5 pl-2 pr-1.5 shadow-[0_12px_32px_-24px_rgba(0,0,0,0.9)] backdrop-blur-xl">
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/[0.04]">
          <MapPin className="h-3.5 w-3.5 text-[#949BA8]" />
        </span>
        <p className="min-w-0 truncate text-[12px] text-silver">
          <span className="font-medium text-porcelain">Trip detected</span>{' '}
          <span className="font-num text-porcelain">+{trip.detected_distance_km.toFixed(1)} km</span>
          <span className="hidden sm:inline"> · {activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : 'vehicle'}</span>
        </p>
        <button
          type="button"
          onClick={confirm}
          className="focus-ring flex h-7 shrink-0 items-center gap-1 rounded-full bg-porcelain px-2.5 text-[11.5px] font-semibold text-obsidian"
        >
          <Check className="h-3 w-3" />
          Add
        </button>
        <button
          type="button"
          onClick={() => dismissTrip(trip.id)}
          aria-label="Dismiss detected trip"
          className="focus-ring flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-white/[0.05] hover:text-porcelain"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
