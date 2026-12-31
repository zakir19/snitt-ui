'use client';

import { Meter as MeterPrimitive } from '@base-ui/react/meter';
import { CircleAlertIcon, TriangleAlertIcon } from 'lucide-react';
import { createContext, use, useState } from 'react';
import { listFormat, numberFormat } from '../../lib/intl.ts';
import { cn } from '../../lib/utils.ts';
import { useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Swap } from '../swap/swap.tsx';

export type MeterTone = 'success' | 'warning' | 'destructive';

export interface MeterThreshold {
  /** The level starts at this value and lasts until the next one. */
  from: number;
  tone: MeterTone;
  /** Said under the bar and to screen readers, so the colour is never the only sign. */
  text: string;
}

export interface MeterSegment {
  /** Stable key for the segment. */
  id: string;
  /** Shown in the legend. */
  label: string;
  value: number;
}

const tones: Record<MeterTone, { fill: string; text: string }> = {
  success: { fill: 'bg-success', text: 'text-success-ink' },
  warning: { fill: 'bg-warning-edge', text: 'text-warning-ink' },
  destructive: { fill: 'bg-destructive', text: 'text-destructive-ink' },
};

/** What `MeterValue` rolls to. Left empty when the ticker would write it differently. */
const Rolling = createContext<{ value: number; format: Intl.NumberFormatOptions } | null>(null);

const COLORS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5', 'bg-chart-6', 'bg-chart-7', 'bg-chart-8'];

export interface MeterProps extends Omit<MeterPrimitive.Root.Props, 'className' | 'value'> {
  /** The measured amount. Leave it out when you pass `segments`. */
  value?: number;
  /** Named parts of the whole, drawn in turn with a legend under the bar. */
  segments?: MeterSegment[];
  /** Levels that change the colour and add words, such as “Almost full”. */
  thresholds?: MeterThreshold[];
  /**
   * How many pieces a single value is cut into.
   * @default 24
   */
  blocks?: number;
  className?: string;
}

/** How much of something is used: storage, budget, seats. For work under way, use `Progress`. */
function Meter({
  value,
  segments,
  thresholds,
  blocks = 24,
  min = 0,
  max = 100,
  format,
  locale: localeProp,
  getAriaValueText,
  className,
  children,
  ...props
}: MeterProps) {
  const own = useLocale();
  const locale = (localeProp as string | undefined) ?? own;
  const total = segments ? segments.reduce((sum, segment) => sum + segment.value, 0) : (value ?? min);
  const level = thresholds?.filter((threshold) => total >= threshold.from).sort((a, b) => a.from - b.from).at(-1);
  const span = max - min || 1;
  const percent: Intl.NumberFormatOptions = { style: 'percent' };
  const write = (amount: number): string =>
    format ? numberFormat(locale, format).format(amount) : numberFormat(locale, percent).format(amount / span);
  const shown = Math.min(max, Math.max(min, total));
  const rolled = format ? { value: shown, format } : { value: (shown - min) / span, format: percent };
  // The ticker sets each character in a box of its own, which would pull joined letters apart.
  // It also only knows the page's locale.
  const rolls = locale === own && !/\p{Script=Arabic}/u.test(numberFormat(locale, rolled.format).format(rolled.value));

  return (
    <MeterPrimitive.Root
      data-slot="meter"
      data-tone={level?.tone}
      value={total}
      min={min}
      max={max}
      format={format}
      locale={locale}
      getAriaValueText={(formatted, amount) => {
        // A meter's children are not read, so the legend has to be in the value too.
        const said = getAriaValueText
          ? [getAriaValueText(formatted, amount)]
          : [formatted, ...(segments ?? []).map((segment) => `${segment.label} ${write(segment.value)}`)];
        if (level) said.push(level.text);
        return listFormat(locale, { style: 'short', type: 'unit' }).format(said);
      }}
      className={cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-1.5', className)}
      {...props}
    >
      <Rolling value={rolls ? rolled : null}>{children}</Rolling>
      <MeterPrimitive.Track data-slot="meter-track" className="col-span-full">
        {segments ? (
          <Parts segments={segments} min={min} max={max} />
        ) : (
          <Blocks count={blocks} fraction={Math.min(1, Math.max(0, (total - min) / (max - min || 1)))} tone={level?.tone} />
        )}
      </MeterPrimitive.Track>
      {level ? (
        <div data-slot="meter-level" className={cn('col-span-full text-sm', tones[level.tone].text)}>
          <Swap value={level.text} effect="fade">
            {level.tone === 'success' ? null : level.tone === 'warning' ? (
              <TriangleAlertIcon aria-hidden="true" className="me-1.5 size-4 shrink-0" />
            ) : (
              <CircleAlertIcon aria-hidden="true" className="me-1.5 size-4 shrink-0" />
            )}
            {level.text}
          </Swap>
        </div>
      ) : null}
      {segments ? (
        <ul data-slot="meter-legend" className="col-span-full flex flex-wrap gap-x-4 gap-y-1 text-sm">
          {segments.map((segment, index) => (
            <li key={segment.id} className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className={cn('size-2.5 shrink-0 rounded-[3px] forced-colors:forced-color-adjust-none forced-colors:border forced-colors:border-[CanvasText]', COLORS[index % COLORS.length])}
              />
              <span className="min-w-0 wrap-anywhere">{segment.label}</span>
              <span className="text-muted-foreground">{write(segment.value)}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </MeterPrimitive.Root>
  );
}

/** A row of small cut pieces. When the value changes they light, or go out, one after the next. */
function Blocks({ count, fraction, tone }: { count: number; fraction: number; tone: MeterTone | undefined }) {
  // Anything above nothing lights a piece, and only a full amount lights them all, so
  // nearly full is not shown as full, nor a small amount as none.
  const lit = fraction <= 0 ? 0 : fraction >= 1 ? count : Math.max(1, Math.min(count - 1, Math.round(fraction * count)));
  const [change, setChange] = useState({ from: lit, to: lit });
  if (change.to !== lit) setChange({ from: change.to, to: lit });
  const step = Math.min(30, 300 / Math.max(1, Math.abs(change.to - change.from)));
  const rising = change.to >= change.from;

  return (
    <span aria-hidden="true" className="flex h-3 gap-(--cut,2px)">
      {Array.from({ length: count }, (_, index) => {
        const on = index < lit;
        const turn = rising ? index - change.from : change.from - 1 - index;
        return (
          <span
            key={index}
            data-slot="meter-block"
            data-on={on || undefined}
            className={cn(
              // Lit pieces stand taller than the rest, so the amount shows in shape too.
              'min-w-0 flex-1 rounded-[2px] border border-transparent [transition:background-color_140ms_ease,scale_var(--spring-loose)] first:rounded-s-full last:rounded-e-full motion-reduce:delay-0! motion-reduce:transition-[background-color]!',
              on
                ? cn(tone ? tones[tone].fill : 'bg-foreground', 'forced-colors:forced-color-adjust-none forced-colors:bg-[Highlight]')
                : 'scale-y-[0.66] bg-secondary',
            )}
            style={{ transitionDelay: `${Math.max(0, turn) * step}ms` }}
          />
        );
      })}
    </span>
  );
}

function Parts({ segments, min, max }: { segments: MeterSegment[]; min: number; max: number }) {
  const span = max - min || 1;
  const ends = segments.reduce<number[]>((all, segment) => [...all, Math.min(100, (all.at(-1) ?? 0) + (segment.value / span) * 100)], []);
  const last = ends.at(-1) ?? 0;
  // Each part is the whole bar seen through its own window, so windows can move without any layout.
  const window = (start: number, end: number, first: boolean, final: boolean): string =>
    `inset(0 calc(${100 - end}%) 0 calc(${start}% + ${first ? '0px' : 'var(--cut, 2px)'}) round ${first ? '6px' : '2px'} ${final ? '6px' : '2px'} ${final ? '6px' : '2px'} ${first ? '6px' : '2px'})`;
  const style = '[transition:clip-path_320ms_var(--ease-snap)] motion-reduce:transition-none';
  return (
    // Drawn left to right and mirrored whole, so the maths is written once.
    <span aria-hidden="true" dir="ltr" className="relative block h-3 overflow-clip rounded-full rtl:-scale-x-100">
      {segments.map((segment, index) => (
        <span
          key={segment.id}
          data-slot="meter-segment"
          className={cn('absolute inset-0 forced-colors:forced-color-adjust-none', COLORS[index % COLORS.length], style)}
          style={{ clipPath: window(ends[index - 1] ?? 0, ends[index] ?? 0, index === 0, index === segments.length - 1 && last >= 100) }}
        />
      ))}
      <span className={cn('absolute inset-0 bg-secondary forced-colors:forced-color-adjust-none forced-colors:bg-[GrayText]', style)} style={{ clipPath: window(last, 100, last === 0, true) }} />
    </span>
  );
}

export interface MeterLabelProps extends Omit<MeterPrimitive.Label.Props, 'className'> {
  className?: string;
}

/** Names what is measured. Without one, give `Meter` an `aria-label`. */
function MeterLabel({ className, ...props }: MeterLabelProps) {
  return (
    <MeterPrimitive.Label data-slot="meter-label" className={cn('min-w-0 text-sm font-medium wrap-anywhere', className)} {...props} />
  );
}

export interface MeterValueProps extends Omit<MeterPrimitive.Value.Props, 'className'> {
  className?: string;
}

/** The amount as text, following `format`. */
function MeterValue({ className, children, ...props }: MeterValueProps) {
  const rolling = use(Rolling);
  return (
    <MeterPrimitive.Value
      data-slot="meter-value"
      className={cn('col-start-2 text-sm text-muted-foreground', className)}
      {...props}
    >
      {/* The part renders its own text unless it gets a function. */}
      {children ?? (rolling ? () => <NumberTicker value={rolling.value} format={rolling.format} /> : undefined)}
    </MeterPrimitive.Value>
  );
}

export { Meter, MeterLabel, MeterValue };
