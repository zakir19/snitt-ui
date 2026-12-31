'use client';

import { ArrowUpIcon, MinusIcon } from 'lucide-react';
import { useLayoutEffect, useRef, type ComponentProps } from 'react';
import { numberFormat } from '../../lib/intl.ts';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';

const defaultLabels = { up: 'Up {amount}', down: 'Down {amount}', same: 'No change' };

/** One figure with its name, and how it has changed. */
function Stat({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="stat"
      className={cn(
        'flex min-w-0 flex-col gap-1 rounded-xl border border-transparent bg-card px-5 py-4 text-card-foreground in-data-[slot=stat-group]:rounded-cut',
        className,
      )}
      {...props}
    />
  );
}

/** What is counted. */
function StatLabel({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="stat-label" className={cn('text-sm text-muted-foreground', className)} {...props} />;
}

export interface StatValueProps extends ComponentProps<'div'> {
  /** The figure. When it changes, its digits roll. Leave it out to write your own children. */
  value?: number;
  /** How to write the figure, for example `{ style: 'currency', currency: 'SEK' }`. */
  format?: Intl.NumberFormatOptions;
}

/** Large figures look torn apart when every digit gets the same room, so they keep their own widths. */
const figures = 'proportional-nums';

/** The figure itself, large. */
function StatValue({ value, format, className, children, ...props }: StatValueProps) {
  return (
    <div data-slot="stat-value" className={cn('text-3xl leading-tight font-semibold tracking-tight wrap-anywhere', className)} {...props}>
      {value === undefined ? children : <NumberTicker value={value} format={format} className={figures} />}
    </div>
  );
}

export interface StatDeltaProps extends ComponentProps<'div'> {
  /** The change. As a share it is `0.12` for 12 percent. */
  value: number;
  /**
   * How to write the change.
   * @default { style: 'percent', maximumFractionDigits: 1 }
   */
  format?: Intl.NumberFormatOptions;
  /**
   * Which direction is good news. Sales going up is good, returns going up is
   * not. `neither` leaves it uncoloured.
   * @default 'up'
   */
  good?: 'up' | 'down' | 'neither';
  /** Your translations of “Up {amount}”, “Down {amount}” and “No change”. */
  labels?: Partial<typeof defaultLabels>;
}

const percent: Intl.NumberFormatOptions = { style: 'percent', maximumFractionDigits: 1 };

/** Which way the figure went, in an arrow and in words. Children say compared with what. */
function StatDelta({ value, format = percent, good = 'up', labels, className, children, ...props }: StatDeltaProps) {
  const text = useLabels('stat', defaultLabels, labels);
  // A change too small to show is no change: “Up 0%” says nothing.
  const written = numberFormat(useLocale(), format);
  const still = written.format(Math.abs(value)) === written.format(0);
  const direction = !still && value > 0 ? 'up' : !still && value < 0 ? 'down' : 'same';
  const tone = direction === 'same' || good === 'neither' ? 'text-muted-foreground' : direction === good ? 'text-success-ink' : 'text-destructive-ink';

  const change = useRef<HTMLSpanElement>(null);
  const previous = useRef(value);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = value;
    if (before === value || !change.current) return;
    // It comes from the side it went to: from below when it rose.
    motion(change.current, { translate: [`0px ${value > before ? 8 : -8}px`, '0px 0px'] }, { spring: 'pop' });
  }, [value]);

  const [before, after] = text[direction].split('{amount}');

  return (
    <div data-slot="stat-delta" data-direction={direction} className={cn('flex flex-wrap items-center gap-x-1.5 text-sm text-muted-foreground', className)} {...props}>
      <span ref={change} className={cn('inline-flex items-center gap-1 font-medium', tone)}>
        {direction === 'same' ? (
          <MinusIcon aria-hidden="true" className="size-4" />
        ) : (
          // One arrow that swings round, so a change of direction is seen to happen.
          <ArrowUpIcon
            aria-hidden="true"
            className={cn('size-4 [transition:rotate_var(--spring-loose)] motion-reduce:transition-none', direction === 'down' && 'rotate-180')}
          />
        )}
        <span className="inline-flex items-center whitespace-pre">
          {before}
          {direction === 'same' ? null : <NumberTicker value={Math.abs(value)} format={format} className={figures} />}
          {after}
        </span>
      </span>
      {children ? <span>{children}</span> : null}
    </div>
  );
}

/** Several figures cut from one block. */
function StatGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="stat-group"
      className={cn('flex w-full flex-wrap gap-(--cut,2px) overflow-clip rounded-xl *:grow *:basis-48', className)}
      {...props}
    />
  );
}

export { Stat, StatDelta, StatGroup, StatLabel, StatValue };
