'use client';

import { Progress as ProgressPrimitive } from '@base-ui/react/progress';
import { useEffect, useRef, type CSSProperties } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({ started: '{name} started', complete: '{name} complete' });

/** Length of the clean break between the two pieces, in hundredths of the ring. */
const GAP = 4.5;

const piece = 'fill-none [transition:stroke-dasharray_320ms_var(--ease-snap),stroke-dashoffset_320ms_var(--ease-snap),stroke_200ms_ease] motion-reduce:transition-[stroke]';

export interface ProgressCircleProps extends Omit<ProgressPrimitive.Root.Props, 'className' | 'value'> {
  /**
   * How far along, between `min` and `max`. `null` means you cannot tell.
   * @default null
   */
  value?: number | null;
  /** Read out when work starts and ends. `{name}` is the `aria-label`, or the text `aria-labelledby` points at. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/** A ring for work under way. It closes and draws a tick when the work is done. */
function ProgressCircle({
  value = null,
  min = 0,
  max = 100,
  labels,
  locale,
  className,
  children,
  ref,
  ...props
}: ProgressCircleProps) {
  const text = useLabels('progress-circle', defaultLabels, labels);
  const own = useLocale();
  const root = useRef<HTMLDivElement | null>(null);
  const ring = useRef<SVGSVGElement>(null);
  const percent = value === null ? null : Math.min(100, Math.max(0, ((value - min) / (max - min || 1)) * 100));
  const phase = percent === null || (percent > 0 && percent < 100) ? 'running' : percent === 100 ? 'complete' : 'idle';
  const was = useRef<typeof phase>(null);
  const done = phase === 'complete';

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const before = was.current;
    was.current = phase;
    const started = phase === 'running' && (before === 'idle' || before === 'complete' || (before === null && value === null));
    const finished = phase === 'complete' && before !== null && before !== 'complete';
    if (finished && ring.current) {
      // The ring snaps shut, then gives a little, once.
      motion(ring.current, { scale: ['1', '1.12', '1'] }, { delay: 240, duration: 360 });
    }
    if (!started && !finished) return;
    const by = root.current?.getAttribute('aria-labelledby')?.split(' ');
    const name =
      by?.map((id) => document.getElementById(id)?.textContent ?? '').join(' ') ?? root.current?.getAttribute('aria-label') ?? '';
    announce(fillLabel(own, started ? text.started : text.complete, { name }).trim());
  }, [phase, value, text, own]);

  // Two arcs with a break at the top and at the end of the fill. No breaks once one piece is all there is.
  const known = percent ?? 26;
  const gap = known > 0 && known < 100 ? GAP : 0;
  // The break must not swallow a small amount: anything above nothing shows.
  const filled = known > 0 ? Math.max(1, known - gap) : 0;
  const left = Math.max(0, 100 - known - gap);

  return (
    <ProgressPrimitive.Root
      data-slot="progress-circle"
      // A span, so it is also valid inside a paragraph or a button.
      render={<span />}
      value={value}
      min={min}
      max={max}
      locale={locale ?? own}
      className={cn('relative inline-grid size-12 shrink-0 place-items-center text-xs font-medium tabular-nums', className)}
      ref={mergeRefs(root, ref)}
      // Base UI says “indeterminate progress” here, in English whatever the language. No value already says it.
      {...(value === null && !props.getAriaValueText ? { 'aria-valuetext': undefined } : null)}
      {...props}
    >
      <svg
        ref={ring}
        viewBox="0 0 36 36"
        aria-hidden="true"
        className={cn(
          'col-start-1 row-start-1 size-full',
          percent === null &&
            'animate-[snitt-spin_1100ms_linear_infinite] motion-reduce:animate-[snitt-circle-wait_2000ms_ease-in-out_infinite]',
        )}
        strokeWidth="4"
      >
        <g className="origin-center -rotate-90">
          <circle
            data-slot="progress-circle-rest"
            cx="18"
            cy="18"
            r="15.5"
            pathLength="100"
            className={cn(piece, 'stroke-secondary forced-colors:stroke-[GrayText]')}
            style={{ strokeDasharray: `${left} ${100 - left}`, strokeDashoffset: -(known + gap / 2) } as CSSProperties}
          />
          <circle
            data-slot="progress-circle-indicator"
            cx="18"
            cy="18"
            r="15.5"
            pathLength="100"
            className={cn(piece, done ? 'stroke-success-edge' : 'stroke-foreground', 'forced-colors:stroke-[Highlight]')}
            style={{ strokeDasharray: `${filled} ${100 - filled}`, strokeDashoffset: -gap / 2 } as CSSProperties}
          />
        </g>
        <path
          d="M11.8 18.4 16.2 22.8 24.4 13.8"
          pathLength="1"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="1 2"
          className={cn(
            'sn-draw stroke-success-edge forced-colors:stroke-[CanvasText]',
            done ? 'delay-300 [stroke-dashoffset:0]' : 'opacity-0 [stroke-dashoffset:1.1]',
          )}
        />
      </svg>
      <span
        data-slot="progress-circle-content"
        className={cn(
          'col-start-1 row-start-1 transition-[opacity,scale] duration-150 motion-reduce:scale-100',
          done && 'scale-75 opacity-0',
        )}
      >
        {children}
      </span>
    </ProgressPrimitive.Root>
  );
}

export { ProgressCircle };
