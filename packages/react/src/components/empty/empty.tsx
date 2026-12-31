'use client';

import { useRender } from '@base-ui/react/use-render';
import { createContext, use, useState, type ComponentProps, type CSSProperties, type ReactElement } from 'react';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { cn } from '../../lib/utils.ts';

export type EmptyArtName = 'search' | 'start' | 'error' | 'lost';

/** True when the block came after the page did, such as after a search. */
const AppearedContext = createContext(false);

/** What is shown where there is nothing yet: no results, a first visit, a failure. */
function Empty({ className, ...props }: ComponentProps<'div'>) {
  const hydrated = useHydrated();
  const [appeared] = useState(hydrated);
  return (
    <AppearedContext value={appeared}>
      <div
        data-slot="empty"
        data-appeared={appeared || undefined}
        className={cn(
          'mx-auto flex w-full max-w-md min-w-0 flex-col items-center gap-1.5 px-4 py-8 text-center wrap-anywhere',
          className,
        )}
        {...props}
      />
    </AppearedContext>
  );
}

/** Holds the drawing, or your own picture. */
function EmptyMedia({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="empty-media" className={cn('mb-3 flex justify-center', className)} {...props} />;
}

interface Piece {
  d: string;
  fill: string;
  /** Where it comes from when the drawing assembles. */
  from: [number, number];
  turn?: string;
  /** Its turn to arrive. Pieces with the same one travel together. */
  order?: number;
}

/** A block with its own radius at each corner: round outside, tight where it was cut. */
function block(x: number, y: number, w: number, h: number, [a, b, c, d]: [number, number, number, number]): string {
  return `M${x + a} ${y}H${x + w - b}a${b} ${b} 0 0 1 ${b} ${b}V${y + h - c}a${c} ${c} 0 0 1 ${-c} ${c}H${x + d}a${d} ${d} 0 0 1 ${-d} ${-d}V${y + a}a${a} ${a} 0 0 1 ${a} ${-a}Z`;
}

const ART: Record<EmptyArtName, Piece[]> = {
  // A list with one row pulled out: the one you looked for is not in it.
  search: [
    { d: block(22, 10, 68, 17, [8, 8, 2, 2]), fill: 'fill-block', from: [0, -22] },
    { d: block(22, 53, 68, 17, [2, 2, 8, 8]), fill: 'fill-block', from: [0, 22] },
    { d: block(36, 31, 68, 18, [8, 8, 8, 8]), fill: 'fill-input', from: [-48, 0], turn: 'rotate(-6 70 40)' },
  ],
  // Three tiles in place and the next one ready to be made.
  start: [
    { d: block(30, 9, 29, 30, [10, 2, 2, 2]), fill: 'fill-block', from: [-24, -18] },
    { d: block(30, 42, 29, 30, [2, 2, 2, 10]), fill: 'fill-block', from: [-24, 18] },
    { d: block(62, 42, 29, 30, [2, 2, 10, 2]), fill: 'fill-block', from: [24, 18] },
    { d: block(67, 4, 29, 30, [10, 10, 10, 10]), fill: 'fill-primary', from: [30, -30] },
    { d: 'M80 12.500V17.500H75v3h5v5h3v-5h5v-3h-5V12.500Z', fill: 'fill-primary-foreground', from: [30, -30], order: 3 },
  ],
  // One block split clean through, the halves no longer meeting.
  error: [
    { d: 'M30 14a8 8 0 0 1 8-8h27L49 68H38a8 8 0 0 1-8-8Z', fill: 'fill-block', from: [2, 3] },
    { d: 'M69 12h15a8 8 0 0 1 8 8v46a8 8 0 0 1-8 8H53Z', fill: 'fill-destructive-edge', from: [-2, -3] },
  ],
  // A page with its corner broken off and gone astray.
  lost: [
    { d: 'M30 18a8 8 0 0 1 8-8h27v22a3 3 0 0 0 3 3h22v31a8 8 0 0 1-8 8H38a8 8 0 0 1-8-8Z', fill: 'fill-block', from: [0, 14] },
    { d: block(75, 6, 23, 23, [3, 9, 3, 3]), fill: 'fill-input', from: [-20, 24], turn: 'rotate(14 86 18)' },
  ],
};

export interface EmptyArtProps extends Omit<ComponentProps<'svg'>, 'name'> {
  /** Which drawing: nothing found, nothing yet, something broke, or page not found. */
  name: EmptyArtName;
}

/** A small drawing made of cut pieces. After an action they assemble, once. */
function EmptyArt({ name, className, ...props }: EmptyArtProps) {
  const appeared = use(AppearedContext);
  return (
    <svg
      data-slot="empty-art"
      viewBox="0 0 120 80"
      width="120"
      height="80"
      aria-hidden="true"
      className={cn('overflow-visible', className)}
      {...props}
    >
      {ART[name].map((piece, index) => (
        <path
          key={piece.d}
          d={piece.d}
          transform={piece.turn}
          style={{ '--from': `${piece.from[0]}px ${piece.from[1]}px`, '--wait': `${60 + (piece.order ?? index) * 50}ms` } as CSSProperties}
          className={cn(
            piece.fill,
            appeared &&
              // The pieces are there first, apart or together, and then snap to their places.
              '[transition:translate_var(--spring-loose)_var(--wait),opacity_90ms_ease] starting:[translate:var(--from)] starting:opacity-0 motion-reduce:[transition:opacity_160ms_ease] motion-reduce:starting:[translate:none]',
          )}
        />
      ))}
    </svg>
  );
}

export interface EmptyTitleProps extends useRender.ComponentProps<'h2'> {
  /** Another element, such as `<h3 />`, to fit your heading levels. */
  render?: ReactElement;
}

/** Says what is missing. */
function EmptyTitle({ className, render, ref, ...props }: EmptyTitleProps) {
  return useRender({
    defaultTagName: 'h2',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'empty-title',
      className: cn('text-base leading-6 font-semibold tracking-tight text-balance', className),
      ...props,
    },
  });
}

/** Why it is empty and what to do next. */
function EmptyDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="empty-description" className={cn('max-w-sm text-sm leading-5 text-pretty text-muted-foreground', className)} {...props} />;
}

/** The ways forward. */
function EmptyActions({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="empty-actions" className={cn('mt-3 flex flex-wrap justify-center gap-2', className)} {...props} />;
}

export { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle };
