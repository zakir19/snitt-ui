'use client';

import { cva } from 'class-variance-authority';
import { createContext, use, useCallback, useLayoutEffect, useRef, type ComponentProps, type ReactNode } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { dateFormat } from '../../lib/intl.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLocale } from '../locale-provider/locale-provider.tsx';

export type TimelineOrientation = 'vertical' | 'horizontal';
export type TimelineAlign = 'start' | 'alternate';
export type TimelineTone = 'default' | 'primary' | 'success' | 'warning' | 'info' | 'destructive';

const TimelineContext = createContext<{ orientation: TimelineOrientation; align: TimelineAlign }>({
  orientation: 'vertical',
  align: 'start',
});

/**
 * Entries added after the first render: the marker lands and the line runs out
 * of it towards its neighbour. What was there from the start stays still.
 */
function useArrivals(): (list: HTMLOListElement | null) => (() => void) | undefined {
  return useCallback((list: HTMLOListElement | null) => {
    if (!list) return undefined;
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        for (const node of record.addedNodes) {
          if (!(node instanceof HTMLElement) || node.hasAttribute('data-ghost')) continue;
          // It drops in once the others have made room, so no words cross.
          motion(node, { opacity: [0, 1] }, { duration: 160, delay: 90, fill: 'backwards' });
          motion(node, { translate: ['0 -12px', '0 0'] }, { spring: 'move', delay: 60, fill: 'backwards' });
          const marker = node.querySelector('[data-slot="timeline-marker"]');
          if (marker) motion(marker, { scale: ['0.4', '1'] }, { spring: 'loose', delay: 60, fill: 'backwards' });
          const line = node.querySelector('[data-slot="timeline-line"]');
          if (line) {
            const sideways = list.dataset.orientation === 'horizontal' && line.clientWidth > line.clientHeight;
            motion(line, { scale: [sideways ? '0 1' : '1 0', '1 1'] }, { spring: 'settle', delay: 120, fill: 'backwards' });
          }
        }
      }
    });
    observer.observe(list, { childList: true });
    return () => observer.disconnect();
  }, []);
}

export interface TimelineProps extends ComponentProps<'ol'> {
  /**
   * `horizontal` lays the entries in a row, and stacks them again when there is
   * not enough room.
   * @default 'vertical'
   */
  orientation?: TimelineOrientation;
  /**
   * `alternate` puts entries on both sides of the line when there is room.
   * Vertical only.
   * @default 'start'
   */
  align?: TimelineAlign;
}

/** A list of things in the order they happened. */
function Timeline({ orientation = 'vertical', align = 'start', className, ref, ...props }: TimelineProps) {
  const moving = useListMotion<HTMLOListElement>();
  const arriving = useArrivals();
  const own = useRef<HTMLOListElement>(null);

  useLayoutEffect(() => {
    const list = own.current;
    if (!list) return;
    const stop = [moving(list), arriving(list)];
    return () => {
      for (const clean of stop) if (typeof clean === 'function') clean();
    };
  }, [moving, arriving]);

  const context = { orientation, align: orientation === 'horizontal' ? 'start' : align };
  return (
    <TimelineContext value={context}>
      <div data-slot="timeline" className="@container w-full min-w-0">
        <ol
          data-slot="timeline-list"
          data-orientation={orientation}
          data-align={context.align}
          className={cn(
            'relative m-0 flex min-w-0 list-none flex-col p-0',
            orientation === 'horizontal' && '@lg:flex-row @lg:items-stretch',
            className,
          )}
          ref={mergeRefs(own, ref)}
          {...props}
        />
      </div>
    </TimelineContext>
  );
}

/** One event. Put a `TimelineMarker` first, then what happened. */
function TimelineItem({ className, children, ...props }: ComponentProps<'li'>) {
  const { orientation, align } = use(TimelineContext);
  return (
    <li
      data-slot="timeline-item"
      className={cn(
        'relative grid min-w-0 grid-cols-[2rem_minmax(0,1fr)] content-start gap-x-3 pb-6 nth-last-[1_of_:not([data-ghost])]:pb-0',
        '*:col-start-2 *:data-[slot=timeline-marker]:col-start-1',
        orientation === 'horizontal' &&
          '@lg:flex-1 @lg:basis-0 @lg:grid-cols-1 @lg:pe-4 @lg:pb-0 @lg:nth-last-[1_of_:not([data-ghost])]:pe-0 @lg:*:col-start-1',
        align === 'alternate' &&
          '@lg:grid-cols-[minmax(0,1fr)_2rem_minmax(0,1fr)] @lg:*:col-start-3 @lg:*:data-[slot=timeline-marker]:col-start-2 @lg:odd:*:not-data-[slot=timeline-marker]:col-start-1 @lg:odd:*:not-data-[slot=timeline-marker]:justify-self-end @lg:odd:*:not-data-[slot=timeline-marker]:text-end @lg:odd:*:data-[slot=timeline-line]:col-start-2',
        className,
      )}
      {...props}
    >
      {/* The line is cut at every marker: each entry owns the piece down to the next. */}
      <span
        aria-hidden="true"
        data-slot="timeline-line"
        className={cn(
          'absolute inset-s-[calc(1rem-1px)] top-9 bottom-1 col-auto! w-0.5 origin-top rounded-full bg-border [:nth-last-child(1_of_:not([data-ghost]))>&]:hidden forced-colors:bg-[CanvasText]',
          orientation === 'horizontal' &&
            '@lg:inset-s-9 @lg:inset-e-1 @lg:top-[calc(1rem-1px)] @lg:bottom-auto @lg:h-0.5 @lg:w-auto @lg:origin-left @lg:rtl:origin-right',
          align === 'alternate' && '@lg:inset-s-[calc(50%-1px)]',
        )}
      />
      {children}
    </li>
  );
}

const markerVariants = cva(
  "relative flex size-8 items-center justify-center self-start rounded-full border [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      tone: {
        default: 'border-input bg-card text-foreground',
        primary: 'border-transparent bg-primary text-primary-foreground',
        success: 'border-transparent bg-success text-success-foreground',
        warning: 'border-transparent bg-warning text-warning-foreground',
        info: 'border-transparent bg-info text-info-foreground',
        destructive: 'border-transparent bg-destructive text-destructive-foreground',
      } satisfies Record<TimelineTone, string>,
    },
    defaultVariants: { tone: 'default' },
  },
);

export interface TimelineMarkerProps extends ComponentProps<'span'> {
  /**
   * What kind of event it is. Say it in the title too: colour alone is not
   * enough.
   * @default 'default'
   */
  tone?: TimelineTone;
}

/** The point on the line. Give it an icon, or leave it empty for a small dot. */
function TimelineMarker({ tone, className, children, ...props }: TimelineMarkerProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="timeline-marker"
      // Spans the rows of the text so that the title starts level with it.
      className={cn(markerVariants({ tone }), 'row-span-4 row-start-1', className)}
      {...props}
    >
      {children ?? <span className="size-2 rounded-full bg-current forced-colors:bg-[CanvasText]" />}
    </span>
  );
}

/** What happened, in a few words. */
function TimelineTitle({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="timeline-title" className={cn('min-w-0 pt-1.5 text-sm leading-5 font-medium text-balance wrap-break-word', className)} {...props} />;
}

export interface TimelineTimeProps extends ComponentProps<'time'> {
  /** A day `2026-06-10`, or a day and time `2026-06-10T14:30`. */
  dateTime: string;
  /** Your own wording. Without it the date is written the way the locale writes it. */
  children?: ReactNode;
  /** How to write it when there are no children. */
  format?: Intl.DateTimeFormatOptions;
}

/** When it happened. */
function TimelineTime({ dateTime, format, children, className, ...props }: TimelineTimeProps) {
  const locale = useLocale();
  let text = children;
  if (text === undefined) {
    // Read and written as UTC, so the clock time stays the one in the string in every zone.
    const moment = new Date(dateTime.includes('T') ? `${dateTime.slice(0, 19)}Z` : `${dateTime}T00:00:00Z`);
    text = Number.isNaN(moment.getTime())
      ? dateTime
      : dateFormat(locale, {
          ...(format ?? { dateStyle: 'medium', ...(dateTime.includes('T') ? { timeStyle: 'short' } : null) }),
          timeZone: 'UTC',
        }).format(moment);
  }
  return (
    <time
      data-slot="timeline-time"
      dateTime={dateTime}
      className={cn('text-sm leading-5 text-muted-foreground', className)}
      {...props}
    >
      {text}
    </time>
  );
}

/** More about it: a note, a comment, a file. */
function TimelineContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="timeline-content"
      className={cn('mt-1.5 min-w-0 text-sm leading-5 text-pretty wrap-break-word text-muted-foreground', className)}
      {...props}
    />
  );
}

export { Timeline, TimelineContent, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle };
