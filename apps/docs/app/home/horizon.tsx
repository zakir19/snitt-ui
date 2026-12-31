import { useEffect, useRef } from 'react';
import { cn } from '@snitt-ui/react/lib/utils';

export interface HorizonProps {
  /** Where the edge is in the middle, as a share of the height. */
  top: number;
  /** How far down the dots go, in pixels. */
  tall: number;
  className?: string;
}

/**
 * The edge of a very large ball covered in dots, seen from just above it. Drawn
 * once, and again when the width changes. Nothing without a script, as it is only light.
 */
export function Horizon({ top, tall, className }: HorizonProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext('2d');
    if (!element || !context) return;
    const draw = (): void => {
      const { clientWidth: width, clientHeight: height } = element;
      const sharp = Math.min(devicePixelRatio, 2);
      element.width = width * sharp;
      element.height = height * sharp;
      context.scale(sharp, sharp);
      const radius = Math.max(1500, width * 1.5);
      const [middle, edge] = [width / 2, height * top];
      context.strokeStyle = 'rgb(170 200 255 / 0.2)';
      context.lineWidth = 1;
      for (const lift of [0, 84]) {
        context.beginPath();
        context.arc(middle, edge - lift + radius, radius, Math.PI * 1.2, Math.PI * 1.8);
        context.stroke();
      }
      // Rows lie closer together towards the edge, as they do on anything round.
      for (let row = 0, down = 6; down < tall; row += 1, down += 5 + down * 0.028) {
        const reach = radius - down;
        const share = down / tall;
        const light = Math.min(1, share * 5) * (1 - share) ** 1.4;
        const size = 0.55 + share * 1.1;
        const gap = (9 + share * 7) / reach;
        const half = Math.asin(Math.min(1, (width / 2 + 20) / reach));
        context.fillStyle = `rgb(${120 + share * 90} ${178 + share * 50} 255 / ${light * 0.85})`;
        for (let turn = (row % 2) * gap * 0.5 - Math.ceil(half / gap) * gap; turn < half; turn += gap) {
          context.fillRect(middle + Math.sin(turn) * reach - size / 2, edge + radius - Math.cos(turn) * reach - size / 2, size, size);
        }
      }
    };
    let last = 0;
    const observer = new ResizeObserver(() => {
      // On a phone the height changes with the bar of the browser, and that is no reason.
      if (element.clientWidth === last) return;
      last = element.clientWidth;
      draw();
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [top, tall]);
  return <canvas ref={canvas} aria-hidden="true" className={cn('hm-horizon', className)} />;
}
