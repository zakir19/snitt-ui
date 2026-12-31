'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

/** `true` picks the second class, for a part that differs between the two states. */
type Pick = (off: string, on: string) => string;

const part = (...classes: string[]): string => cn('snitt-part', ...classes);
const drawn = 'opacity-100 [stroke-dashoffset:0]';
const undrawn = 'opacity-0 [stroke-dashoffset:1]';
const line = { pathLength: 1, strokeDasharray: '1 2' } as const;

/** Drawn on the 24 pixel grid with a 2 pixel round stroke, like the rest of the icons. */
const ICONS = {
  /** Three lines that cross into a close sign. */
  menu: (pick) => (
    <>
      <path d="M4 6h16" className={part(pick('', 'translate-y-[6px] rotate-45'))} />
      <path d="M4 12h16" className={part(pick('', 'scale-x-0 opacity-0'))} />
      <path d="M4 18h16" className={part(pick('', '-translate-y-[6px] -rotate-45'))} />
    </>
  ),
  /** A plus that turns into a close sign. */
  close: (pick) => (
    <g className={part(pick('', 'rotate-[135deg]'))}>
      <path d="M5 12h14" />
      <path d="M12 5v14" />
    </g>
  ),
  /** A plus whose upright folds down into a minus. */
  minus: (pick) => (
    <>
      <path d="M5 12h14" className={part(pick('', 'rotate-180'))} />
      <path d="M12 5v14" className={part(pick('', 'rotate-90'))} />
    </>
  ),
  /** A chevron that bends through flat to point the other way. */
  chevron: (pick) => (
    <>
      <path d="m6 9 6 6" className={part(pick('', '-rotate-90'))} />
      <path d="m18 9-6 6" className={part(pick('', 'rotate-90'))} />
    </>
  ),
  /** A tick that draws itself. */
  check: (pick) => <path d="m5 12.5 4.5 4.5L19 7" {...line} className={part(pick(undrawn, drawn))} />,
  /** Two sheets that make way for a tick. */
  copy: (pick) => (
    <>
      <g className={part(pick('', 'scale-75 opacity-0'))}>
        <rect x="9" y="9" width="12" height="12" rx="2" />
        <path d="M5 15a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2" />
      </g>
      <path d="m5 12.5 4.5 4.5L19 7" {...line} className={part(pick(undrawn, `${drawn} delay-75`))} />
    </>
  ),
  /** An eye that is struck through. The stroke is cut out of the eye. */
  eye: (pick, id) => (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" stroke="none" />
        <path d="M3 3l18 18" stroke="black" strokeWidth="6" {...line} className={part(pick(undrawn, drawn))} />
      </mask>
      <g mask={`url(#${id})`}>
        <path d="M2.1 12.3a1 1 0 0 1 0-.6 10.8 10.8 0 0 1 19.8 0 1 1 0 0 1 0 .6 10.8 10.8 0 0 1-19.8 0" />
        <circle cx="12" cy="12" r="3" className={part(pick('', 'scale-75'))} />
      </g>
      <path d="M3 3l18 18" {...line} className={part(pick(undrawn, drawn))} />
    </>
  ),
  /** A sun whose rays pull in while a bite is taken out of it. */
  moon: (pick, id) => (
    <>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="white" stroke="none" />
        <circle cx="16.5" cy="7.5" r="6.5" fill="black" stroke="none" className={part(pick('translate-x-[9px] -translate-y-[9px]', ''))} />
      </mask>
      <circle cx="12" cy="12" r="8.5" fill="currentColor" stroke="none" mask={`url(#${id})`} className={part(pick('scale-[0.53]', ''))} />
      <g className={part(pick('', 'scale-50 rotate-45 opacity-0'))}>
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M6.3 17.7l-1.4 1.4M19.1 4.9l-1.4 1.4" />
      </g>
    </>
  ),
  /** An arrow that leaves, and the stop button behind it. */
  stop: (pick) => (
    <>
      <g className={part(pick('', '-translate-y-[8px] opacity-0'))}>
        <path d="M12 19V5" />
        <path d="m5 12 7-7 7 7" />
      </g>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.5" fill="currentColor" stroke="none" className={part(pick('scale-50 opacity-0', ''))} />
    </>
  ),
  /** A bell that rings once when it is switched on. */
  bell: (pick, _id, switched) => (
    <g className={part('origin-top', pick('', switched ? 'motion-safe:animate-[snitt-ring_620ms_ease-out]' : ''))}>
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" fill="currentColor" className={part(pick('scale-50 opacity-0', ''))} />
    </g>
  ),
  /** Outlines that fill from the middle. */
  heart: (pick) => (
    <Filling pick={pick} d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" />
  ),
  star: (pick) => (
    <Filling pick={pick} d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9Z" />
  ),
  bookmark: (pick) => <Filling pick={pick} d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16Z" />,
  /** A lock whose shackle lifts. */
  unlock: (pick) => (
    <>
      <path d="M7 11V7a5 5 0 0 1 10 0v4" className={part('origin-bottom-left', pick('', '-translate-y-[2.5px] -rotate-[14deg]'))} />
      <rect x="3" y="11" width="18" height="11" rx="2" />
    </>
  ),
  /** A magnifying glass that turns into a close sign. */
  search: (pick) => (
    <>
      <circle cx="11" cy="11" r="7" className={part(pick('', 'scale-50 opacity-0'))} />
      <path d="M16.2 16.2 21 21" className={part(pick('', 'opacity-0 -translate-x-[6px] -translate-y-[6px]'))} />
      <path d="M6 6l12 12" {...line} className={part(pick(undrawn, drawn))} />
      <path d="M18 6 6 18" {...line} className={part(pick(undrawn, `${drawn} delay-75`))} />
    </>
  ),
  /** Four corners that turn inwards. */
  collapse: (pick) => (
    <>
      {['M8 3H5a2 2 0 0 0-2 2v3', 'M21 8V5a2 2 0 0 0-2-2h-3', 'M3 16v3a2 2 0 0 0 2 2h3', 'M16 21h3a2 2 0 0 0 2-2v-3'].map((d) => (
        <path key={d} d={d} className={part(pick('', 'rotate-180'))} />
      ))}
    </>
  ),
  /** A speaker whose waves draw in. */
  sound: (pick) => (
    <>
      <path d="M11 4.7a.7.7 0 0 0-1.2-.5L6.4 7.6a1.4 1.4 0 0 1-1 .4H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.4a1.4 1.4 0 0 1 1 .4l3.4 3.4a.7.7 0 0 0 1.2-.5Z" />
      <path d="M15.5 9a4.5 4.5 0 0 1 0 6" {...line} className={part(pick(undrawn, drawn))} />
      <path d="M18.8 6a9 9 0 0 1 0 12" {...line} className={part(pick(undrawn, `${drawn} delay-75`))} />
      <path d="M16 9.5l5 5M21 9.5l-5 5" className={part(pick('', 'scale-50 opacity-0'))} />
    </>
  ),
} satisfies Record<string, (pick: Pick, id: string, switched: boolean) => ReactNode>;

function Filling({ pick, d }: { pick: Pick; d: string }) {
  return (
    <>
      <path d={d} />
      <path d={d} fill="currentColor" className={part(pick('scale-0 opacity-0', ''))} /> {/* lint-ok: scale-zero - it fills a shape that is already there */}
    </>
  );
}

export type AnimatedIconName = keyof typeof ICONS;

/** All names, for a picker or a preview. */
const animatedIconNames = Object.keys(ICONS) as AnimatedIconName[];

export interface AnimatedIconProps extends Omit<ComponentProps<'svg'>, 'name' | 'children'> {
  /** Named after its second state: `menu` is the exception, because everybody calls it that. */
  name: AnimatedIconName;
  /** Which of its two states it is in. Change it and the icon moves there. */
  active: boolean;
}

/** An icon with two states that turns from one into the other. */
function AnimatedIcon({ name, active, className, ...props }: AnimatedIconProps) {
  const id = useId();
  // Arriving already switched on is not being switched on.
  const [first] = useState(active);
  const [switched, setSwitched] = useState(false);
  if (!switched && active !== first) setSwitched(true);
  const pick: Pick = (off, on) => (active ? on : off);
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      data-slot="animated-icon"
      data-active={active || undefined}
      className={cn('size-4 shrink-0 overflow-visible', className)}
      {...props}
    >
      {ICONS[name](pick, id, switched)}
    </svg>
  );
}

export { AnimatedIcon, animatedIconNames };
