import { motion } from 'framer-motion';
import { MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { FuelStation } from '@/lib/fuel';

interface StationPromptProps {
  station: FuelStation;
  onLog: () => void;
  onDismiss: () => void;
}

export function StationPrompt({ station, onLog, onDismiss }: StationPromptProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="glass relative mb-4 overflow-hidden rounded-2xl border-telemetry-emerald/25 p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-telemetry-emerald/25 bg-telemetry-emerald/10">
          <MapPin className="h-4 w-4 text-telemetry-emerald" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[12.5px] font-medium text-porcelain">
            Gas station detected · {station.name}
          </p>
          <p className="text-[11.5px] text-silver">
            Stationary for 3+ minutes within {station.distanceM} m. Log this refuel?
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button size="sm" onClick={onLog}>
            Log refuel
          </Button>
          <Button size="sm" variant="ghost" onClick={onDismiss}>
            Not now
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
