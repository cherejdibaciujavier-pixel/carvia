import { SeamlessLoopVideo } from '@/components/effects/SeamlessLoopVideo';
import { useAmbientVideos } from '@/lib/ambientVideos';
import { cn } from '@/lib/utils';

type Scrim = 'left' | 'bottom' | 'left-bottom' | 'soft' | 'none';

interface AmbientVideoProps {
  src: string;
  poster: string;
  opacity: number;
  scrim?: Scrim;
  className?: string;
}

const SCRIMS: Record<Scrim, string> = {
  left:
    'bg-[linear-gradient(90deg,rgba(8,9,12,0.94)_0%,rgba(8,9,12,0.84)_30%,rgba(8,9,12,0.5)_60%,rgba(8,9,12,0.04)_90%,transparent_100%)]',
  bottom:
    'bg-[linear-gradient(0deg,rgba(8,9,12,0.94)_0%,rgba(8,9,12,0.78)_34%,rgba(8,9,12,0.28)_72%,transparent_100%)]',
  'left-bottom':
    'bg-[linear-gradient(90deg,rgba(8,9,12,0.9)_0%,rgba(8,9,12,0.58)_48%,rgba(8,9,12,0.04)_88%,transparent_100%),linear-gradient(0deg,rgba(8,9,12,0.9)_0%,rgba(8,9,12,0.28)_42%,transparent_72%)]',
  soft:
    'bg-[linear-gradient(90deg,rgba(15,17,22,0.92)_0%,rgba(15,17,22,0.6)_44%,rgba(15,17,22,0.08)_88%,transparent_100%)]',
  none: '',
};

/**
 * One calm, non-interactive video plane for cockpit heroes. The preference is
 * read per mount, so switching tabs only ever decodes the active tab's clip.
 */
export function AmbientVideo({
  src,
  poster,
  opacity,
  scrim = 'left',
  className,
}: AmbientVideoProps) {
  const { playVideos } = useAmbientVideos();

  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden bg-[#08090C]', className)}
    >
      <div className="absolute inset-0" style={{ opacity }}>
        {playVideos ? (
          <SeamlessLoopVideo
            src={src}
            poster={poster}
            playbackRate={0.8}
            preload="metadata"
            className="absolute inset-0"
          />
        ) : (
          <img src={poster} alt="" className="h-full w-full object-cover" />
        )}
      </div>
      {scrim !== 'none' ? <div className={cn('absolute inset-0', SCRIMS[scrim])} /> : null}
    </div>
  );
}
