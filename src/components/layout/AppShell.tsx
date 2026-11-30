import { motion } from 'framer-motion';
import { CarFront, Fuel, LayoutDashboard, UserRound, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type CockpitTab = 'overview' | 'maintenance' | 'fuel' | 'garage' | 'account';

export const NAV_ITEMS: { id: CockpitTab; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', short: 'Overview', icon: LayoutDashboard },
  { id: 'maintenance', label: 'Maintenance', short: 'Service', icon: Wrench },
  { id: 'fuel', label: 'Fuel & Trips', short: 'Fuel', icon: Fuel },
  { id: 'garage', label: 'Garage', short: 'Garage', icon: CarFront },
  { id: 'account', label: 'Account', short: 'Account', icon: UserRound },
];

interface AppShellProps {
  children: ReactNode;
  tab: CockpitTab;
  onTabChange: (tab: CockpitTab) => void;
  header: ReactNode;
}

export function AppShell({ children, tab, onTabChange, header }: AppShellProps) {
  return (
    <div className="app-canvas min-h-dvh">
      {header}
      <main className="relative mx-auto w-full max-w-5xl space-y-8 px-5 pb-[calc(8rem+env(safe-area-inset-bottom))] pt-[calc(8rem+env(safe-area-inset-top))] md:px-8 md:pt-[calc(7rem+env(safe-area-inset-top))]">
        {children}
      </main>

      <nav
        aria-label="Primary cockpit navigation"
        className="fixed inset-x-0 bottom-0 z-[90] flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),10px)] sm:pb-5"
      >
        <div className="flex w-full max-w-md items-center justify-center gap-0.5 rounded-full border border-white/[0.08] bg-[#0B0C10] p-1.5 sm:max-w-lg">
          {NAV_ITEMS.map((item) => {
            const active = item.id === tab;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'focus-ring relative flex flex-1 flex-col items-center gap-1 rounded-full px-1 py-2 text-[10.5px] font-medium transition-colors duration-300 sm:flex-row sm:justify-center sm:gap-2 sm:px-3 sm:py-2.5 sm:text-[11px]',
                  active ? 'text-[#ECEEF2]' : 'text-[#68707E] hover:text-[#949BA8]',
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="bottom-nav-pill"
                    className="absolute inset-0 rounded-full bg-white/[0.07]"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                ) : null}
                <Icon className="relative z-10 h-4 w-4" strokeWidth={active ? 2 : 1.6} />
                <span className="relative z-10 hidden whitespace-nowrap sm:inline">{item.label}</span>
                <span className="relative z-10 sm:hidden">{item.short}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
