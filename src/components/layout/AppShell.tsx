import { motion } from 'framer-motion';
import { CarFront, Fuel, LayoutDashboard, UserRound, Wrench } from 'lucide-react';
import type { ReactNode } from 'react';
import { useI18n } from '@/i18n';
import type { Dict } from '@/i18n/types';
import { cn } from '@/lib/utils';

export type CockpitTab = 'overview' | 'maintenance' | 'fuel' | 'garage' | 'account';

export const NAV_ITEMS: {
  id: CockpitTab;
  labelKey: keyof Dict['nav'];
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'overview', labelKey: 'overview', icon: LayoutDashboard },
  { id: 'maintenance', labelKey: 'maintenance', icon: Wrench },
  { id: 'fuel', labelKey: 'fuel', icon: Fuel },
  { id: 'garage', labelKey: 'garage', icon: CarFront },
  { id: 'account', labelKey: 'account', icon: UserRound },
];

interface AppShellProps {
  children: ReactNode;
  tab: CockpitTab;
  onTabChange: (tab: CockpitTab) => void;
  header: ReactNode;
}

export function AppShell({ children, tab, onTabChange, header }: AppShellProps) {
  const { t } = useI18n();

  return (
    <div className="app-canvas min-h-dvh">
      {header}
      <main className="relative mx-auto w-full max-w-5xl space-y-8 px-5 pb-[calc(8rem+env(safe-area-inset-bottom))] pt-[calc(8rem+env(safe-area-inset-top))] md:px-8 md:pt-[calc(7rem+env(safe-area-inset-top))]">
        {children}
      </main>

      <nav
        aria-label="Infricar cockpit"
        translate="no"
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
                <span className="relative z-10 whitespace-nowrap">{t.nav[item.labelKey]}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
