import { SeamlessLoopVideo } from '@/components/effects/SeamlessLoopVideo';
import { cn } from '@/lib/utils';

interface VideoBackdropProps {
  src: string;
  poster: string;
  className?: string;
  overlayClassName?: string;
  dim?: number;
}

export function VideoBackdrop({ src, poster, className, overlayClassName, dim = 0.35 }: VideoBackdropProps) {
  return (
    <div className={cn('absolute inset-0 overflow-hidden bg-obsidian', className)} aria-hidden>
      <SeamlessLoopVideo
        src={src}
        poster={poster}
        className="absolute inset-0"
        videoClassName="opacity-100"
      />
      <div
        className={cn('absolute inset-0 video-vignette', overlayClassName)}
        style={{ backgroundColor: `rgba(5, 5, 7, ${dim})` }}
      />
    </div>
  );
}
