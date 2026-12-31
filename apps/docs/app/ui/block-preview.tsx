import { useEffect, useRef, useState } from 'react';
import { cn } from '@snitt-ui/react/lib/utils';

export const WIDTHS = { phone: 390, tablet: 820, desktop: 1280 } as const;
export type PreviewWidth = keyof typeof WIDTHS;

/**
 * A block in a window of its own, so it has the width it was made for. It is
 * scaled down when there is less room, the way a photo of a screen would be.
 */
export function BlockPreview({
  name,
  title,
  height,
  width = 'desktop',
  still = false,
  className,
}: {
  name: string;
  title: string;
  height: number;
  width?: PreviewWidth;
  /** Only to look at, for a list of blocks. */
  still?: boolean;
  className?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(0);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(() => setRoom(element.clientWidth));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // On a very wide screen the preview takes the room there is.
  const pixels = width === 'desktop' ? Math.max(WIDTHS.desktop, room) : WIDTHS[width];
  const scale = room ? Math.min(1, room / pixels) : 1;
  return (
    <div ref={box} className={cn('relative w-full overflow-clip', className)} style={{ height: height * scale }}>
      {room ? (
        <iframe
          src={`/preview/${name}`}
          title={still ? undefined : `${title}, live`}
          loading="lazy"
          inert={still}
          aria-hidden={still || undefined}
          tabIndex={still ? -1 : undefined}
          className="absolute top-0 left-1/2 origin-top border-0 bg-background [transition:width_var(--spring-settle)] motion-reduce:transition-none"
          style={{ width: pixels, height, transform: `translateX(-50%) scale(${scale})` }}
        />
      ) : null}
    </div>
  );
}
