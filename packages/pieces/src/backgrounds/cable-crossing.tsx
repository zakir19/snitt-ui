'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useSize } from '../kit/live.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cable-crossing{position:relative;width:100%;height:calc(var(--h)*3)}
.sp-cable-crossing-stage{position:sticky;top:0;height:var(--h);overflow:clip;background:light-dark(#c9b99c,#2e2a24)}
.sp-cable-crossing svg{position:absolute;inset:0;width:100%;height:100%}
@media (forced-colors:active){.sp-cable-crossing svg{forced-color-adjust:none}}
`;

/** Height of one crossing and distance between two ropes. */
const ROW = 74;
const APART = 46;

type Point = readonly [number, number];

/** A rope from one crossing to the next: its outline and the little V of every stitch along it. */
function rope(from: Point, to: Point): { path: string; stitches: string } {
  const middle = (from[1] + to[1]) / 2;
  const path = `M${from[0]} ${from[1]}C${from[0]} ${middle} ${to[0]} ${middle} ${to[0]} ${to[1]}`;
  let stitches = '';
  for (let step = 0; step < 8; step++) {
    const t = (step + 0.5) / 8;
    const u = 1 - t;
    const x = from[0] * (u * u * u + 3 * u * u * t) + to[0] * (3 * u * t * t + t * t * t);
    const y = from[1] * u * u * u + 3 * middle * u * t + to[1] * t * t * t;
    const dx = (to[0] - from[0]) * 6 * u * t;
    const dy = 3 * ((middle - from[1]) * u * u + (to[1] - middle) * t * t);
    const long = Math.hypot(dx, dy) || 1;
    const ax = dx / long;
    const ay = dy / long;
    for (const side of [-1, 1]) {
      // One leg of the stitch: a short fat stroke leaning in to the middle.
      stitches += `M${(x - ax * 4 - ay * side * 8).toFixed(1)} ${(y - ay * 4 + ax * side * 8).toFixed(1)}Q${(x - ay * side * 6 + ax * 2).toFixed(1)} ${(y + ax * side * 6 + ay * 2).toFixed(1)} ${(x + ax * 5 - ay * side * 1.5).toFixed(1)} ${(y + ay * 5 + ax * side * 1.5).toFixed(1)}`;
    }
  }
  return { path, stitches };
}

export interface CableCrossingProps extends ComponentProps<'div'> {
  /** Height of the piece of knitting in view, in pixels. It stays while you scroll through three times that. */
  height?: number;
  /** Colour of the wool. Any CSS colour. */
  color?: string;
  /** Colour of the one rope you can follow through the plait. */
  accent?: string;
}

/** Ropes of knitting that hang straight until you scroll, then cross over and under one another into a plait. */
export function CableCrossing({ height = 360, color = 'light-dark(#f3ead6,#b9ab8f)', accent = 'var(--sp-tone)', className, style, children, ...props }: CableCrossingProps) {
  const box = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const { width } = useSize(box, { width: 320, height });

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const read = (): void => {
      const all = element.getBoundingClientRect();
      const stage = element.firstElementChild?.getBoundingClientRect();
      if (stage && all.height > stage.height) setProgress(Math.min(1, Math.max(0, (stage.top - all.top) / (all.height - stage.height))));
    };
    read();
    document.addEventListener('scroll', read, { capture: true, passive: true });
    return () => document.removeEventListener('scroll', read, { capture: true });
  }, []);

  const ropes = Math.max(4, Math.floor(width / APART / 2) * 2);
  const place = (slot: number): number => width / 2 + (slot - (ropes - 1) / 2) * APART;
  const rows = Math.ceil(height / ROW) + 1;
  // Where each rope is now, and which slot it belongs to once the crossing is done.
  const xs = Array.from({ length: ropes }, (_, index) => place(index));
  const slots = Array.from({ length: ropes }, (_, index) => index);
  const pieces: { key: string; path: string; stitches: string; main: boolean; lift: number; over: boolean }[] = [];
  for (let row = 0; row < rows; row++) {
    const top = row * ROW - ROW / 2;
    // One row turns after another, from the top of the work down.
    const turned = Math.min(1, Math.max(0, (progress * (rows + 1.4)) / 1.04 - row));
    const t = turned * turned * (3 - 2 * turned);
    const made = slots.map((slot, strand) => {
      const first = row % 2;
      const paired = slot >= first && slot - first < Math.floor((ropes - first) / 2) * 2;
      const goes = paired ? ((slot - first) % 2 === 0 ? 1 : -1) : 0;
      const from = xs[strand] ?? 0;
      const to = from + goes * APART * t;
      xs[strand] = to;
      slots[strand] = slot + goes;
      return { key: `${row}-${strand}`, ...rope([from, top], [to, top + ROW]), main: strand === 2, lift: goes === 1 ? Math.sin(Math.PI * turned) : 0, over: goes === 1 && turned > 0 };
    });
    pieces.push(...made.sort((a, b) => Number(a.over) - Number(b.over)));
  }

  return (
    <>
      <Style name="cable-crossing">{css}</Style>
      <div {...props} ref={box} className={classes('sp sp-cable-crossing', className)} style={{ ...vars({ '--h': `${height}px` }), ...style }}>
        <div className="sp-cable-crossing-stage">
          <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <defs>
              {/* The ground: rows of small purl bumps. */}
              <pattern id="sp-cable-crossing-purl" width="11.5" height="9.25" patternUnits="userSpaceOnUse">
                <path d="M0 3q2.9 4.5 5.75 0q2.9 -4.5 5.75 0" fill="none" stroke="#00000026" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M0 1.6q2.9 4.5 5.75 0q2.9 -4.5 5.75 0" fill="none" stroke="#ffffff2e" strokeWidth="1.2" />
              </pattern>
            </defs>
            <rect width={width} height={height} fill="url(#sp-cable-crossing-purl)" />
            {pieces.map(({ key, path, stitches, main, lift, over }) => (
              <g key={key} fill="none" strokeLinecap="butt">
                {/* Only a rope on its way over throws a shadow, and only from its middle. */}
                {over && <path d={path} pathLength={1} strokeDasharray="0 .18 .64 1" stroke="#2a1d0c" strokeOpacity={0.2 + lift * 0.14} strokeWidth={30} transform={`translate(${3 + lift * 5} ${2 + lift * 6})`} />}
                <path d={path} stroke={main ? accent : color} strokeWidth={27 + lift * 4} />
                <path d={path} stroke="#000" strokeOpacity={0.14} strokeWidth={27 + lift * 4} />
                <path d={stitches} stroke={main ? accent : color} strokeWidth={6.4} strokeLinecap="round" />
                <path d={stitches} stroke="#fff" strokeOpacity={main ? 0.12 : 0.22} strokeWidth={2} strokeLinecap="round" transform="translate(-1 -1)" />
              </g>
            ))}
          </svg>
          {children}
        </div>
      </div>
    </>
  );
}
