'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { useEffect, useRef, type ComponentProps } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { PopoverContent } from '../popover/popover.tsx';

export interface ContextPart {
  label: string;
  tokens: number;
}

export interface ContextCost {
  amount: number;
  /** An ISO currency code, such as `SEK`. */
  currency: string;
}

const defaultLabels = defineLabels({
  name: 'Context {percent} used',
  title: 'Context',
  used: { one: '{used} of {limit} token', other: '{used} of {limit} tokens' },
  free: 'Free',
  other: 'Other',
  cost: 'Cost so far',
  nearlyFull: 'Nearly full',
  full: 'Full',
});

export type ContextMeterLabels = typeof defaultLabels;

/** One colour for each part, in order. The list beside the bar names them. */
const FILLS = ['bg-chart-1', 'bg-chart-2', 'bg-chart-3', 'bg-chart-4', 'bg-chart-5'];

export interface ContextMeterProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** Tokens in use. */
  used: number;
  /** Tokens the model can hold. Your app knows this, the component does not. */
  limit: number;
  /** What the used tokens are spent on. What it does not cover shows as “Other”. */
  parts?: ContextPart[];
  /** What it has cost so far, worked out by you. */
  cost?: ContextCost;
  /**
   * The share at which it starts warning, from 0 to 1.
   * @default 0.8
   */
  warnAt?: number;
  /** Replaces the built-in texts. */
  labels?: Partial<ContextMeterLabels>;
}

/** How full the context is: a small ring and a share, with the breakdown one press away. */
function ContextMeter({ used, limit, parts = [], cost, warnAt = 0.8, labels: own, className, ...props }: ContextMeterProps) {
  const labels = useLabels('context-meter', defaultLabels, own);
  const locale = useLocale();
  const share = limit > 0 ? Math.min(1, Math.max(0, used / limit)) : 0;
  const level = share >= 1 ? 'full' : share >= warnAt ? 'warning' : 'ok';
  const percent = numberFormat(locale, { style: 'percent', maximumFractionDigits: 0 }).format(share);
  const compact = numberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 });
  const known = parts.reduce((sum, part) => sum + part.tokens, 0);
  const rows = [...parts, ...(used > known ? [{ label: labels.other, tokens: used - known }] : [])];
  const free = Math.max(0, limit - used);
  const before = useRef(level);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (level !== before.current && level !== 'ok') announce(level === 'full' ? labels.full : labels.nearlyFull);
    before.current = level;
  }, [level, labels]);

  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger
        data-slot="context-meter"
        data-level={level}
        aria-label={fillLabel(locale, labels.name, { percent })}
        className={cn(
          'sn-press sn-focus sn-target relative inline-flex h-8 cursor-pointer items-center gap-2 rounded-md border border-transparent ps-2 pe-2.5 text-sm text-muted-foreground tabular-nums hover:bg-accent hover:text-foreground data-popup-open:bg-accent data-popup-open:text-foreground',
          level === 'warning' && 'text-warning-ink hover:text-warning-ink data-popup-open:text-warning-ink',
          level === 'full' && 'text-destructive-ink hover:text-destructive-ink data-popup-open:text-destructive-ink',
          className,
        )}
        {...props}
      >
        <svg viewBox="0 0 20 20" aria-hidden="true" className="size-4.5 shrink-0 -rotate-90">
          <circle cx="10" cy="10" r="8" fill="none" strokeWidth="3.5" className="stroke-input/50" />
          <circle
            cx="10"
            cy="10"
            r="8"
            fill="none"
            strokeWidth="3.5"
            pathLength={100}
            strokeDasharray="100 100"
            style={{ strokeDashoffset: 100 - share * 100 }}
            className={cn(
              '[transition:stroke-dashoffset_var(--spring-move),stroke_200ms] motion-reduce:transition-none',
              level === 'ok' ? 'stroke-foreground' : level === 'warning' ? 'stroke-warning-edge' : 'stroke-destructive-edge',
            )}
          />
        </svg>
        <NumberTicker value={share} format={{ style: 'percent', maximumFractionDigits: 0 }} />
      </PopoverPrimitive.Trigger>
      <PopoverContent aria-label={labels.title} side="top" className="grid w-72 gap-3 p-3.5 text-sm">
        <div>
          <p className="flex items-baseline justify-between gap-3">
            <span className="font-semibold">{labels.title}</span>
            {level === 'ok' ? null : (
              <span className={level === 'full' ? 'text-destructive-ink' : 'text-warning-ink'}>
                {level === 'full' ? labels.full : labels.nearlyFull}
              </span>
            )}
          </p>
          <p className="text-muted-foreground tabular-nums">{fillLabel(locale, labels.used, { count: limit, used: compact.format(used), limit: compact.format(limit) })}</p>
        </div>
        {/* The bar pours in from the start, one part after another. */}
        <div aria-hidden="true" data-slot="context-meter-bar" className="flex h-2.5 gap-0.5 overflow-clip rounded-full">
          {rows.map((row, index) => (
            <span
              key={row.label}
              style={{ flexGrow: row.tokens, transitionDelay: `${Math.min(index, 5) * 25}ms` }}
              className={cn(
                'min-w-0.5 basis-0 origin-left border border-transparent [transition:scale_var(--spring-settle),opacity_120ms] starting:scale-x-0 starting:opacity-0 motion-reduce:starting:scale-x-100 rtl:origin-right forced-colors:bg-[CanvasText]',
                FILLS[index % FILLS.length],
              )}
            />
          ))}
          {free > 0 ? <span style={{ flexGrow: free }} className="basis-0 border border-transparent bg-muted" /> : null}
        </div>
        <dl data-slot="context-meter-parts" className="grid gap-1">
          {rows.map((row, index) => (
            <div key={row.label} className="flex items-center gap-2">
              <span aria-hidden="true" className={cn('size-2.5 shrink-0 rounded-[3px] border border-transparent', FILLS[index % FILLS.length])} />
              <dt className="min-w-0 flex-1 truncate">{row.label}</dt>
              <dd className="text-muted-foreground tabular-nums">{compact.format(row.tokens)}</dd>
            </div>
          ))}
          <div className="flex items-center gap-2">
            <span aria-hidden="true" className="size-2.5 shrink-0 rounded-[3px] border border-input bg-muted" />
            <dt className="flex-1">{labels.free}</dt>
            <dd className="text-muted-foreground tabular-nums">{compact.format(free)}</dd>
          </div>
        </dl>
        {cost ? (
          <div aria-hidden="true" className="sn-slice -mx-3.5 bg-muted" />
        ) : null}
        {cost ? (
          <p className="flex justify-between gap-3">
            <span>{labels.cost}</span>
            <span className="font-medium tabular-nums">
              {numberFormat(locale, { style: 'currency', currency: cost.currency }).format(cost.amount)}
            </span>
          </p>
        ) : null}
      </PopoverContent>
    </PopoverPrimitive.Root>
  );
}

export { ContextMeter };
