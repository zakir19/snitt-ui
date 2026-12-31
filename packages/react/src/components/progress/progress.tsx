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

export interface ProgressProps extends Omit<ProgressPrimitive.Root.Props, 'className' | 'value'> {
  /**
   * How far along, between `min` and `max`. `null` means you cannot tell.
   * @default null
   */
  value?: number | null;
  /** Cuts the bar into this many equal pieces, one for each step of the work. */
  segments?: number;
  /**
   * Read out when work starts and ends. `{name}` is the label. Steps in between
   * are not announced.
   */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/** A bar for work that is under way. The fill and what is left are two pieces with a cut between them. */
function Progress({
  value = null,
  min = 0,
  max = 100,
  segments,
  labels,
  locale,
  className,
  children,
  ref,
  ...props
}: ProgressProps) {
  const text = useLabels('progress', defaultLabels, labels);
  const own = useLocale();
  const root = useRef<HTMLDivElement | null>(null);
  const fraction = value === null ? null : Math.min(1, Math.max(0, (value - min) / (max - min || 1)));
  const phase = fraction === null || (fraction > 0 && fraction < 1) ? 'running' : fraction === 1 ? 'complete' : 'idle';
  const was = useRef<typeof phase>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    const before = was.current;
    was.current = phase;
    // What was already under way or finished when the page loaded is not news.
    const started = phase === 'running' && (before === 'idle' || before === 'complete' || (before === null && value === null));
    const finished = phase === 'complete' && before !== null && before !== 'complete';
    if (!started && !finished) return;
    const track = root.current?.querySelector('[data-slot=progress-track]');
    // Once the two pieces have met, the whole bar swells and settles. `transform`,
    // because `scale` is what mirrors the track right to left.
    if (finished && track) {
      motion(track, { transform: ['scaleY(1)', 'scaleY(1.9)', 'scaleY(1)'] }, { delay: 260, duration: 360 });
    }
    const by = root.current?.getAttribute('aria-labelledby')?.split(' ');
    const name =
      root.current?.querySelector('[data-slot=progress-label]')?.textContent ??
      by?.map((id) => document.getElementById(id)?.textContent ?? '').join(' ') ??
      root.current?.getAttribute('aria-label') ??
      '';
    announce(fillLabel(own, started ? text.started : text.complete, { name }).trim());
  }, [phase, value, text, own]);

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      value={value}
      min={min}
      max={max}
      locale={locale ?? own}
      className={cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5', className)}
      ref={mergeRefs(root, ref)}
      // Base UI says “indeterminate progress” here, in English whatever the language. No value already says it.
      {...(value === null && !props.getAriaValueText ? { 'aria-valuetext': undefined } : null)}
      {...props}
    >
      {children}
      {/* Drawn left to right and mirrored whole, so the maths is written once. */}
      <ProgressPrimitive.Track
        data-slot="progress-track"
        dir="ltr"
        className="relative col-span-full h-2 overflow-clip rounded-full rtl:-scale-x-100"
      >
        {fraction === null ? <Unknown /> : segments && segments > 1 ? <Segments count={segments} fraction={fraction} /> : <Pieces fraction={fraction} />}
      </ProgressPrimitive.Track>
    </ProgressPrimitive.Root>
  );
}

const fill = 'bg-foreground data-complete:bg-success forced-colors:forced-color-adjust-none forced-colors:bg-[Highlight]';
const rest = 'bg-secondary forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]';

function Pieces({ fraction }: { fraction: number }) {
  // The cut is there only while both pieces exist. At the end it closes.
  const cut = fraction > 0 && fraction < 1;
  const style = {
    '--p': `${fraction * 100}%`,
    '--g': cut ? 'var(--cut, 2px)' : '0px',
    '--r': cut ? '2px' : '4px',
  } as CSSProperties;
  return (
    <span style={style} className="contents">
      <span
        data-slot="progress-indicator"
        data-complete={fraction === 1 || undefined}
        className={cn(
          'absolute inset-0 [clip-path:inset(0_calc(100%-var(--p))_0_0_round_4px_var(--r)_var(--r)_4px)] [transition:clip-path_320ms_var(--ease-snap),background-color_200ms_ease_200ms] motion-reduce:[transition:background-color_200ms_ease]',
          fill,
        )}
      />
      <span
        data-slot="progress-rest"
        className={cn(
          'absolute inset-0 [clip-path:inset(0_0_0_min(100%,calc(var(--p)+var(--g)))_round_var(--r)_4px_4px_var(--r))] [transition:clip-path_320ms_var(--ease-snap)] motion-reduce:transition-none',
          rest,
        )}
      />
    </span>
  );
}

function Segments({ count, fraction }: { count: number; fraction: number }) {
  const done = fraction === 1;
  return Array.from({ length: count }, (_, index) => {
    const start = (index / count) * 100;
    const end = ((index + 1) / count) * 100;
    const half = done ? '-0.5px' : 'var(--cut, 2px) / 2';
    const before = index === 0 ? '0px' : half;
    const after = index === count - 1 ? '0px' : half;
    const full = Math.min(1, Math.max(0, fraction * count - index));
    return (
      <span
        key={index}
        data-slot="progress-segment"
        className={cn(
          'absolute inset-0 [transition:clip-path_240ms_var(--ease-snap)] motion-reduce:transition-none',
          rest,
        )}
        style={{
          clipPath: `inset(0 calc(${100 - end}% + ${after}) 0 calc(${start}% + ${before}) round ${done ? '0px' : '2px'})`,
        }}
      >
        <span
          data-complete={done || undefined}
          className={cn(
            'absolute inset-y-0 origin-left [transition:scale_var(--spring-move),background-color_200ms_ease] motion-reduce:[transition:background-color_200ms_ease]',
            fill,
          )}
          // Joined pieces overlap by a hair, or a pale seam shows where each one ends.
          style={{
            insetInlineStart: done ? `calc(${start}% - 0.5px)` : `${start}%`,
            width: done ? `calc(${100 / count}% + 1px)` : `${100 / count}%`,
            scale: `${full} 1`,
          }}
        />
      </span>
    );
  });
}

function Unknown() {
  return (
    <>
      <span className={cn('absolute inset-0', rest)} />
      <span
        data-slot="progress-indicator"
        className={cn(
          'absolute inset-y-0 inset-s-0 w-2/5 animate-[snitt-progress-run_1400ms_var(--ease-glide)_infinite] rounded-full ring-2 ring-background motion-reduce:w-full motion-reduce:animate-[snitt-progress-wait_2000ms_ease-in-out_infinite]',
          fill,
        )}
      />
    </>
  );
}

export interface ProgressLabelProps extends Omit<ProgressPrimitive.Label.Props, 'className'> {
  className?: string;
}

/** Names the bar. Without one, give `Progress` an `aria-label`. */
function ProgressLabel({ className, ...props }: ProgressLabelProps) {
  return (
    <ProgressPrimitive.Label
      data-slot="progress-label"
      className={cn('min-w-0 text-sm font-medium wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface ProgressValueProps extends Omit<ProgressPrimitive.Value.Props, 'className'> {
  className?: string;
}

/** The value as text, `45%` unless you set `format`. */
function ProgressValue({ className, ...props }: ProgressValueProps) {
  return (
    <ProgressPrimitive.Value
      data-slot="progress-value"
      className={cn('col-start-2 text-sm text-muted-foreground tabular-nums', className)}
      {...props}
    />
  );
}

export { Progress, ProgressLabel, ProgressValue };
