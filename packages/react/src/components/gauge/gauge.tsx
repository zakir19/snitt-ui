'use client';

import { useEffect, useId, useRef, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { listFormat, numberFormat } from '../../lib/intl.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Swap } from '../swap/swap.tsx';

export type GaugeTone = 'success' | 'warning' | 'destructive' | 'info';
export type GaugeSize = 'sm' | 'default' | 'lg';

export interface GaugeThreshold {
  /** The level starts at this value and lasts until the next one. */
  from: number;
  /** Written under the number and read out, so colour is never the only sign. */
  label: string;
  /** Colours the lit segments and the level's arc. */
  tone?: GaugeTone;
}

const tones: Record<GaugeTone, { fill: string; stroke: string; text: string }> = {
  success: { fill: 'fill-success-edge', stroke: 'stroke-success-edge', text: 'text-success-ink' },
  warning: { fill: 'fill-warning-edge', stroke: 'stroke-warning-edge', text: 'text-warning-ink' },
  destructive: { fill: 'fill-destructive-edge', stroke: 'stroke-destructive-edge', text: 'text-destructive-ink' },
  info: { fill: 'fill-info-edge', stroke: 'stroke-info-edge', text: 'text-info-ink' },
};

const sizes: Record<GaugeSize, { box: string; value: string; text: string }> = {
  sm: { box: 'w-40', value: 'text-xl', text: 'text-xs' },
  default: { box: 'w-60', value: 'text-3xl', text: 'text-sm' },
  lg: { box: 'w-80', value: 'text-5xl', text: 'text-base' },
};

/** The dial opens at the bottom: from eight o'clock to four o'clock. */
const SWEEP = 240;
const START = -SWEEP / 2;
const CENTER = 100;
const HEIGHT = 166;

/** A point on the dial. Rounded, so server and browser write the same text. */
function point(angle: number, radius: number): string {
  const radians = (angle * Math.PI) / 180;
  return `${(CENTER + radius * Math.sin(radians)).toFixed(2)} ${(CENTER - radius * Math.cos(radians)).toFixed(2)}`;
}

function arc(from: number, to: number, radius: number): string {
  return `M ${point(from, radius)} A ${radius} ${radius} 0 ${to - from > 180 ? 1 : 0} 1 ${point(to, radius)}`;
}

function sector(from: number, to: number, outer: number, inner: number): string {
  return `${arc(from, to, outer)} L ${point(to, inner)} A ${inner} ${inner} 0 0 0 ${point(from, inner)} Z`;
}

export interface GaugeProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The reading. `null` when there is none yet: the needle is put away. */
  value: number | null;
  /**
   * The low end of the dial.
   * @default 0
   */
  min?: number;
  /**
   * The high end of the dial.
   * @default 100
   */
  max?: number;
  /** Names what is measured, under the dial. Without one, give `aria-label`. */
  label?: ReactNode;
  /** Levels with words, such as “Too cold”. Each gets an arc around the dial. */
  thresholds?: readonly GaugeThreshold[];
  /** How to write the number, for example `{ style: 'unit', unit: 'celsius' }`. */
  format?: Intl.NumberFormatOptions;
  /**
   * How many pieces the arc is cut into.
   * @default 32
   */
  segments?: number;
  /**
   * Width of the dial.
   * @default 'default'
   */
  size?: GaugeSize;
}

/** A dial for one reading that moves both ways: a temperature, a score, a load. */
function Gauge({
  value,
  min = 0,
  max = 100,
  label,
  thresholds,
  format,
  segments = 32,
  size = 'default',
  className,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  ...props
}: GaugeProps) {
  const locale = useLocale();
  const labelId = useId();
  const text = useLabels('gauge', { empty: 'No reading' });
  const reading = value === null || !Number.isFinite(value) ? null : value;
  const count = Math.max(2, Math.round(segments));
  const span = max - min || 1;
  const clamp = (amount: number): number => Math.min(1, Math.max(0, (amount - min) / span));
  const write = (amount: number): string => numberFormat(locale, format).format(amount);

  const levels = [...(thresholds ?? [])].sort((a, b) => a.from - b.from);
  const level = reading === null ? undefined : levels.findLast((item) => reading >= item.from);
  const tone = level?.tone ? tones[level.tone] : undefined;

  // Said only when the reading crosses into another level: every tick would be noise.
  const said = useRef(level?.label);
  useEffect(prepareAnnouncer, []);
  useEffect(() => {
    if (said.current === level?.label) return;
    said.current = level?.label;
    if (level) {
      const name = ariaLabel ?? (typeof label === 'string' ? label : undefined);
      announce(name ? `${name}: ${level.label}` : level.label);
    }
  }, [level, ariaLabel, label]);

  const step = SWEEP / count;
  const gap = Math.min(1.4, step * 0.3);
  const scale = sizes[size];

  return (
    <div data-slot="gauge" data-tone={level?.tone} className={cn('inline-flex max-w-full flex-col items-center gap-1', className)} {...props}>
      <div
        data-slot="gauge-dial"
        role={reading === null ? 'group' : 'meter'}
        aria-label={ariaLabel}
        aria-labelledby={labelledBy ?? (label && !ariaLabel ? labelId : undefined)}
        aria-valuemin={reading === null ? undefined : min}
        aria-valuemax={reading === null ? undefined : max}
        aria-valuenow={reading === null ? undefined : Math.min(max, Math.max(min, reading))}
        aria-valuetext={
          reading === null
            ? undefined
            : level
              ? listFormat(locale, { style: 'short', type: 'unit' }).format([write(reading), level.label])
              : write(reading)
        }
        className={cn(
          'relative max-w-full [transition:--snitt-gauge-at_var(--spring-settle)] motion-reduce:transition-none',
          scale.box,
        )}
        style={{ '--snitt-gauge-at': (reading === null ? 0 : clamp(reading) * count).toFixed(3) } as CSSProperties}
      >
        <svg viewBox={`0 0 200 ${HEIGHT}`} aria-hidden="true" className="block w-full overflow-visible rtl:-scale-x-100">
          {levels.map((item, index) => {
            const from = START + clamp(item.from) * SWEEP + (clamp(item.from) > 0 ? 0.9 : 0);
            const next = levels[index + 1]?.from ?? max;
            const to = START + clamp(next) * SWEEP - (clamp(next) < 1 ? 0.9 : 0);
            return to > from ? (
              <path
                key={item.from}
                data-slot="gauge-level"
                d={arc(from, to, 96)}
                fill="none"
                strokeWidth={3}
                className={cn(item.tone ? tones[item.tone].stroke : 'stroke-input', 'forced-colors:stroke-[CanvasText]')}
              />
            ) : null;
          })}
          {Array.from({ length: count }, (_, index) => {
            const from = START + index * step + gap / 2;
            const path = sector(from, from + step - gap, 89, 74);
            return (
              <g key={index} data-slot="gauge-segment">
                <path d={path} className="fill-secondary forced-colors:fill-none forced-colors:stroke-[CanvasText]" strokeWidth={0.75} />
                <path
                  d={path}
                  className={cn('[transition:fill_200ms_ease]', tone?.fill ?? 'fill-chart-1', 'forced-colors:fill-[Highlight]')}
                  // Lights as the needle goes over it: the browser keeps opacity between 0 and 1.
                  style={{ opacity: `calc(var(--snitt-gauge-at) - ${index})` }}
                />
              </g>
            );
          })}
          <g
            data-slot="gauge-needle"
            className={cn('[transition:opacity_150ms_ease]', reading === null && 'opacity-0')}
            style={{
              rotate: `calc(${START}deg + var(--snitt-gauge-at) * ${(SWEEP / count).toFixed(4)}deg)`,
              transformOrigin: `${CENTER}px ${CENTER}px`,
              transformBox: 'view-box',
            }}
          >
            <path
              d="M 97 100 L 99.25 34 Q 100 32.5 100.75 34 L 103 100 L 102 111 Q 100 113 98 111 Z"
              className="fill-foreground stroke-background forced-colors:fill-[CanvasText]"
              strokeWidth={1.5}
              strokeLinejoin="round"
              paintOrder="stroke"
            />
          </g>
          <circle cx={CENTER} cy={CENTER} r={7.5} className="fill-foreground forced-colors:fill-[CanvasText]" />
          <circle cx={CENTER} cy={CENTER} r={2.5} className="fill-background forced-colors:fill-[Canvas]" />
        </svg>
        <div className="pointer-events-none absolute inset-x-0 top-[69%] flex flex-col items-center text-center leading-tight">
          <span data-slot="gauge-value" className={cn('font-semibold tabular-nums', scale.value)}>
            {reading === null ? <span className="text-muted-foreground">–</span> : <NumberTicker value={reading} format={format} />}
          </span>
          <span data-slot="gauge-level-label" className={cn('max-w-[60%] font-medium [transition:color_200ms_ease] wrap-anywhere', scale.text, tone?.text ?? 'text-muted-foreground')}>
            <Swap value={reading === null ? text.empty : (level?.label ?? '')} effect="fade">
              {reading === null ? text.empty : level?.label}
            </Swap>
          </span>
        </div>
        {[min, max].map((end, index) => (
          <span
            key={index}
            data-slot="gauge-limit"
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute top-[88%] w-[24%] text-center text-xs text-muted-foreground tabular-nums',
              index === 0 ? 'inset-s-[3%]' : 'inset-e-[3%]',
            )}
          >
            {write(end)}
          </span>
        ))}
      </div>
      {label ? (
        <span id={labelId} data-slot="gauge-label" className={cn('max-w-full text-center font-medium wrap-anywhere', scale.text)}>
          {label}
        </span>
      ) : null}
    </div>
  );
}

export { Gauge };
