import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface TabItem<T extends string> {
  id: T;
  label: string;
  icon?: ReactNode;
  badge?: ReactNode;
}

interface SegmentedTabsProps<T extends string> {
  items: TabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId?: string;
  className?: string;
  size?: 'sm' | 'md';
}

/**
 * Shared-element tab strip. The glowing pill uses Framer Motion's layoutId so
 * it physically travels between options instead of cross-fading.
 */
export function SegmentedTabs<T extends string>({
  items,
  value,
  onChange,
  layoutId = 'segmented-pill',
  className,
  size = 'md',
}: SegmentedTabsProps<T>) {
  return (
    <div
      role="tablist"
      className={cn(
        'cn-hide-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-white/[0.07] bg-black/30 p-1',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cn(
              'focus-ring relative flex shrink-0 items-center gap-2 rounded-full font-medium transition-colors duration-300',
              size === 'sm' ? 'px-3 py-1.5 text-[11.5px]' : 'px-4 py-2 text-xs',
              active ? 'text-porcelain' : 'text-silver hover:text-porcelain',
            )}
          >
            {active ? (
              <motion.span
                layoutId={layoutId}
                className="absolute inset-0 rounded-full border border-white/15 bg-white/[0.08]"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              />
            ) : null}
            <span className="relative z-10 flex items-center gap-1.5">
              {item.icon}
              {item.label}
              {item.badge}
            </span>
          </button>
        );
      })}
    </div>
  );
}
