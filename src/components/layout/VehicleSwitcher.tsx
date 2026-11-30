import { AnimatePresence, motion } from 'framer-motion';
import { Car, Check, ChevronDown, Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useGarage } from '@/lib/store';
import { cn } from '@/lib/utils';

interface VehicleSwitcherProps {
  onAddVehicle: () => void;
  compact?: boolean;
}

export function VehicleSwitcher({ onAddVehicle, compact }: VehicleSwitcherProps) {
  const { garage, activeVehicle, setActiveVehicle } = useGarage();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => (garage.vehicles.length ? setOpen((value) => !value) : onAddVehicle())}
        aria-expanded={open}
        aria-haspopup="listbox"
        className="focus-ring glass group flex items-center gap-2.5 rounded-full py-1.5 pl-2 pr-3 transition-colors hover:border-white/20 sm:py-2 sm:pl-2.5"
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/[0.05] sm:h-8 sm:w-8">
          <Car className="h-3.5 w-3.5 text-[#949BA8]" />
        </span>
        <span className="flex min-w-0 flex-col items-start leading-tight">
          <span className="max-w-[120px] truncate text-[11.5px] font-medium text-porcelain sm:max-w-[190px] sm:text-xs">
            {activeVehicle ? `${activeVehicle.make} ${activeVehicle.model}` : 'Add vehicle'}
          </span>
          <span className="hidden text-[11.5px] uppercase tracking-[0.10em] text-[#7C8494] sm:block">
            {activeVehicle ? `${activeVehicle.year} · ${activeVehicle.engine}` : 'Your garage is empty'}
          </span>
        </span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 text-slate-500 transition-transform duration-300', open && 'rotate-180')}
        />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="absolute left-0 top-full z-[110] mt-2 w-[280px] rounded-xl border border-white/[0.08] bg-[#0F1116] p-2 sm:left-auto sm:right-0 sm:w-[320px]"
            role="listbox"
            aria-label="Active vehicle"
          >
            <p className="px-3 pb-2 pt-1 text-[11px] text-[#68707E]">Active vehicle</p>
            <div className="cn-hide-scrollbar max-h-64 space-y-1 overflow-y-auto">
              {garage.vehicles.map((vehicle) => {
                const active = vehicle.id === activeVehicle?.id;
                return (
                  <button
                    key={vehicle.id}
                    role="option"
                    aria-selected={active}
                    onClick={() => {
                      setActiveVehicle(vehicle.id);
                      setOpen(false);
                    }}
                    className={cn(
                      'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors',
                      active ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]',
                    )}
                  >
                    <span
                      className="h-8 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: vehicle.paint_color }}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-medium text-porcelain">
                        {vehicle.make} {vehicle.model}
                      </span>
                      <span className="block text-[11.5px] text-slate-500">
                        {vehicle.year} · {vehicle.engine} · {Math.round(vehicle.current_mileage).toLocaleString('en-GB')} km
                      </span>
                    </span>
                    {active ? <Check className="h-4 w-4 shrink-0 text-[#ECEEF2]" /> : null}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onAddVehicle();
              }}
              className="mt-1 flex w-full items-center gap-2 rounded-xl border border-dashed border-white/10 px-3 py-2.5 text-xs text-silver transition-colors hover:border-white/20 hover:text-porcelain"
            >
              <Plus className="h-3.5 w-3.5" />
              Add another vehicle
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
