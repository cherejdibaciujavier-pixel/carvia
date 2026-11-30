import { animated, to, useSpring } from '@react-spring/web';
import { useGesture } from '@use-gesture/react';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
  disabled?: boolean;
}

/**
 * Hairline surface that tilts gently toward the pointer and paints a
 * metallic spotlight border at the cursor position.
 */
export function TiltCard({ children, className, intensity = 6, disabled }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [{ rotateX, rotateY, scale }, api] = useSpring(() => ({
    rotateX: 0,
    rotateY: 0,
    scale: 1,
    config: { mass: 0.6, tension: 280, friction: 28 },
  }));

  const bind = useGesture(
    {
      onMove: ({ xy: [x, y], currentTarget }) => {
        if (disabled) return;
        const element = (currentTarget as HTMLElement | null) ?? ref.current;
        if (!element) return;
        const rect = element.getBoundingClientRect();
        const px = (x - rect.left) / rect.width;
        const py = (y - rect.top) / rect.height;
        element.style.setProperty('--spot-x', `${px * 100}%`);
        element.style.setProperty('--spot-y', `${py * 100}%`);
        element.style.setProperty('--spot-o', '1');
        api.start({
          rotateX: (0.5 - py) * intensity,
          rotateY: (px - 0.5) * intensity,
          scale: 1.008,
        });
      },
      onHover: ({ hovering }) => {
        if (disabled) return;
        if (!hovering) {
          api.start({ rotateX: 0, rotateY: 0, scale: 1 });
          ref.current?.style.setProperty('--spot-o', '0');
        }
      },
    },
  );

  return (
    <animated.div
      {...bind()}
      ref={ref}
      className={cn('spotlight glass glass-inset rounded-3xl shadow-cockpit', className)}
      style={{
        transform: to(
          [rotateX, rotateY, scale],
          (rx, ry, s) => `perspective(1200px) rotateX(${rx}deg) rotateY(${ry}deg) scale(${s})`,
        ),
        transformStyle: 'preserve-3d',
        willChange: 'transform',
      }}
    >
      {children}
    </animated.div>
  );
}
