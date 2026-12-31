'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { hash } from '../kit/random.ts';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-hoop-overlap-bar{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-bottom:8px}
.sp-hoop-overlap-pick{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 14px;border-radius:999px;box-shadow:inset 0 0 0 1.500px var(--sp-edge);font-size:13px;font-weight:600;transition:background-color 140ms,color 140ms,box-shadow 140ms,scale var(--sp-press)}
.sp-hoop-overlap-pick:active{scale:.95}
.sp-hoop-overlap-pick[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper);box-shadow:none}
.sp-hoop-overlap-pick i{width:14px;height:14px;border-radius:50%;border:4px solid var(--c)}
.sp-hoop-overlap-hoop{transition:translate 760ms cubic-bezier(.3,1.3,.5,1),rotate 900ms cubic-bezier(.3,1.25,.5,1),opacity 160ms}
.sp-hoop-overlap-hoop[data-out]{opacity:0;transition:translate 360ms cubic-bezier(.5,0,.8,.4),rotate 360ms ease-in,opacity 200ms 160ms}
.sp-hoop-overlap-ring{fill:none;stroke:var(--c);stroke-width:6}
.sp-hoop-overlap-tape{fill:none;stroke:var(--sp-card);stroke-width:6;opacity:.55}
.sp-hoop-overlap .sp-hoop-overlap-name{font-size:13px;font-weight:700}
.sp-hoop-overlap-count[data-late]{animation:sp-hoop-overlap-in 200ms 560ms both}
@keyframes sp-hoop-overlap-in{from{opacity:0}}
.sp-hoop-overlap-dot{fill:var(--sp-ink);transition:translate var(--t) cubic-bezier(.34,1.35,.45,1) var(--d),opacity 160ms}
.sp-hoop-overlap-dot[data-out]{fill:var(--sp-edge)}
.sp-hoop-overlap-dot[data-dim]{opacity:.18}
.sp-hoop-overlap .sp-hoop-overlap-count{font-size:14px;font-weight:800;paint-order:stroke;stroke:var(--sp-paper);stroke-width:4px;stroke-linejoin:round}
@media (prefers-reduced-motion:reduce){.sp-hoop-overlap :is(.sp-hoop-overlap-hoop,.sp-hoop-overlap-dot,.sp-hoop-overlap-pick){transition:opacity 150ms}}
@media (forced-colors:active){.sp-hoop-overlap-ring,.sp-hoop-overlap-dot{forced-color-adjust:none}.sp-hoop-overlap-dot{fill:CanvasText}}
`;

export interface HoopOverlapProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** Up to three things, each with its own hoop. */
  sets: readonly string[];
  /** How many there are of each combination of those things. */
  groups: readonly { in: readonly string[]; count: number }[];
  /** What one dot is, in the plural. */
  unit: string;
  /** Which hoops are in the ring at first. */
  defaultShown?: readonly string[];
}

type Spot = readonly [number, number];

/** Room between dots. A crowded overlap gets the next smaller one. */
const PITCHES = [11, 10, 9, 8, 7] as const;
const BENCH = 50;
/** Where the hoops stand around the middle, in hoop radii, by how many are in the ring. */
const PLACES: readonly (readonly Spot[])[] = [[], [[0, 0.15]], [[-0.53, 0.15], [0.53, 0.15]], [[-0.57, -0.33], [0.57, -0.33], [0, 0.66]]];
/** Where a hoop waits outside: to the left, to the right and below. */
const WINGS: readonly Spot[] = [[-260, 0], [260, 0], [0, 240]];

/** Each dot is one of a crowd and each hoop one thing. Bring hoops into the ring and the dots scurry into the overlap they belong to. */
export function HoopOverlap({ label, sets, groups, unit, defaultShown, className, ...props }: HoopOverlapProps) {
  const [picked, setShown] = useState<readonly string[] | null>(null);
  const shown = picked ?? defaultShown ?? sets.slice(0, 2);
  const hoops = sets.slice(0, 3);
  const ringed = hoops.filter((name) => shown.includes(name));
  /** Which of the hoops in the ring somebody belongs to, one bit each. */
  const maskOf = (members: readonly string[]): number => hoops.reduce((mask, name, i) => (ringed.includes(name) && members.includes(name) ? mask | (1 << i) : mask), 0);
  const tally = new Map<number, number>();
  const dots = groups.flatMap((group) => {
    const mask = maskOf(group.in);
    return Array.from({ length: group.count }, () => {
      const place = tally.get(mask) ?? 0;
      tally.set(mask, place + 1);
      return { mask, place };
    });
  });
  const regions = [...tally.keys()].sort((a, b) => a - b);
  const names = (mask: number): string => hoops.filter((_, i) => mask & (1 << i)).join(' and ');
  const say = (mask: number): string => `${formatNumber(tally.get(mask) ?? 0)} ${unit}: ${mask ? `${names(mask)}${ringed.length > 1 ? ' only'.repeat(Number(names(mask) !== ringed.join(' and '))) : ''}` : 'none of these'}`;

  const layout = (plot: Plot) => {
    const radius = Math.min(96, (plot.width - 10) / 3.2);
    const middle: Spot = [plot.width / 2, 26 + radius * 1.33];
    const centres = hoops.map((name, i): Spot => {
      const [dx, dy] = PLACES[ringed.length]![ringed.indexOf(name)] ?? PLACES[3]![i]!;
      return [middle[0] + dx * radius, middle[1] + dy * radius];
    });
    const inside = (x: number, y: number): number => hoops.reduce((mask, name, i) => (ringed.includes(name) && Math.hypot(x - centres[i]![0], y - centres[i]![1]) < radius ? mask | (1 << i) : mask), 0);
    // A grid of places, none of them on a hoop, sorted into the overlaps they lie in.
    const seat = (pitch: number): Map<number, { label: Spot; seats: Spot[] }> => {
      const free = new Map<number, Spot[]>();
      for (let row = 0, y = 8; y < plot.height - BENCH; row += 1, y += pitch * 0.9) {
        for (let x = 8 + (row % 2) * (pitch / 2); x < plot.width - 8; x += pitch) {
          const clear = ringed.every((name) => {
            const [cx, cy] = centres[hoops.indexOf(name)]!;
            return Math.abs(Math.hypot(x - cx, y - cy) - radius) > pitch * 0.75;
          });
          const mask = inside(x, y);
          if (clear && mask) free.set(mask, [...(free.get(mask) ?? []), [x, y]]);
        }
      }
      const spots = new Map<number, { label: Spot; seats: Spot[] }>();
      for (const [mask, list] of free) {
        const cx = list.reduce((sum, [x]) => sum + x, 0) / list.length;
        const cy = list.reduce((sum, [, y]) => sum + y, 0) / list.length;
        const far = ([x, y]: Spot): number => Math.hypot(x - cx, y - cy);
        const heart = list.reduce((best, spot) => (far(spot) < far(best) ? spot : best), list[0]!);
        // The count stands in the middle and the dots gather around it.
        const seats = list.filter(([x, y]) => Math.abs(x - heart[0]) > 13 || Math.abs(y - heart[1]) > 10);
        seats.sort((a, b) => Math.hypot(a[0] - heart[0], a[1] - heart[1]) - Math.hypot(b[0] - heart[0], b[1] - heart[1]));
        spots.set(mask, { label: heart, seats });
      }
      return spots;
    };
    let pitch: number = PITCHES[0];
    let spots = seat(pitch);
    for (const smaller of PITCHES.slice(1)) {
      if (regions.every((mask) => !mask || (spots.get(mask)?.seats.length ?? 0) >= (tally.get(mask) ?? 0))) break;
      pitch = smaller;
      spots = seat(pitch);
    }
    // Everyone else waits on the bench along the bottom.
    const rest = tally.get(0) ?? 0;
    // They close up to stay in one row, and only a large crowd takes a second.
    const step = Math.max(pitch * 0.8, Math.min(pitch, (plot.width - 96) / Math.max(1, rest)));
    const wide = Math.max(1, Math.floor((plot.width - 96) / step));
    const bench = Array.from({ length: rest }, (_, i): Spot => [84 + (i % wide) * step, plot.height - 28 + Math.floor(i / wide) * pitch]);
    spots.set(0, { label: [40, plot.height - 28], seats: bench });
    return { radius, centres, inside, spots, size: pitch * 0.35 };
  };

  return (
    <>
      <Style name="hoop-overlap">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-hoop-overlap', className)}
        height={386}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        table={{ columns: ['Bought', unit], rows: groups.map((group) => [group.in.join(' and ') || 'None of these', formatNumber(group.count)]) }}
        before={() => (
          <div className="sp-hoop-overlap-bar" role="group" aria-label="Hoops in the ring">
            {hoops.map((name, i) => (
              <button
                key={name}
                type="button"
                className="sp-hoop-overlap-pick"
                aria-pressed={ringed.includes(name)}
                style={vars({ '--c': `var(--sp-${i + 1})` })}
                onClick={() => setShown(ringed.includes(name) ? ringed.filter((other) => other !== name) : [...ringed, name])}
              >
                <i />
                {name}
              </button>
            ))}
          </div>
        )}
        explore={(plot) => {
          const { spots, inside } = layout(plot);
          return {
            count: regions.length,
            at: (index) => spots.get(regions[index] ?? 0)?.label ?? [0, 0],
            find: (x, y) => {
              const found = regions.indexOf(y > plot.height - BENCH ? 0 : inside(x, y) || -1);
              return found < 0 ? null : found;
            },
            text: (index) => say(regions[index] ?? 0),
          };
        }}
      >
        {(plot) => {
          const { radius, centres, spots, size } = layout(plot);
          const active = plot.active === null ? null : regions[plot.active];
          const round = 2 * Math.PI * radius;
          return (
            <>
              {hoops.map((name, i) => {
                const out = !ringed.includes(name);
                const [x, y] = centres[i]!;
                const [wx, wy] = out ? WINGS[i]! : [0, 0];
                const below = ringed.length === 3 && ringed.indexOf(name) === 2;
                return (
                  <g key={name} className="sp-hoop-overlap-hoop" data-out={out || undefined} style={{ translate: `${(x + wx).toFixed(2)}px ${(y + wy).toFixed(2)}px`, ...vars({ '--c': `var(--sp-${i + 1})` }) }}>
                    {/* It rolls in, so the tape on it turns as it travels. */}
                    <g className="sp-hoop-overlap-hoop" style={{ rotate: `${out ? (i === 1 ? 260 : -260) : 0}deg`, opacity: 1 }}>
                      <circle className="sp-hoop-overlap-ring" r={radius} />
                      <circle className="sp-hoop-overlap-tape" r={radius} strokeDasharray={`7 ${(round / 12 - 7).toFixed(2)}`} />
                    </g>
                    <text className="sp-hoop-overlap-name" y={below ? radius + 20 : -radius - 9} textAnchor="middle">
                      {`${name} ${formatNumber(groups.reduce((sum, group) => sum + (group.in.includes(name) ? group.count : 0), 0))}`}
                    </text>
                  </g>
                );
              })}
              {dots.map(({ mask, place }, i) => {
                const [x, y] = spots.get(mask)?.seats[place] ?? [-20, -20];
                return (
                  <circle
                    key={i}
                    className="sp-hoop-overlap-dot"
                    data-out={mask === 0 || undefined}
                    data-dim={(active !== null && mask !== active) || undefined}
                    r={size.toFixed(2)}
                    style={{ translate: `${x.toFixed(2)}px ${y.toFixed(2)}px`, ...vars({ '--d': `${Math.round(120 + hash(i, 1) * 240)}ms`, '--t': `${Math.round(420 + hash(i, 2) * 380)}ms` }) }}
                  />
                );
              })}
              {regions.map((mask) => {
                const spot = spots.get(mask)?.label;
                if (!spot) return null;
                return (
                  // A new ring has new regions, and their counts wait until the dots are there.
                  <text key={`${ringed.join()} ${mask}`} data-late={picked !== null || undefined} className="sp-hoop-overlap-count" x={spot[0].toFixed(2)} y={spot[1].toFixed(2)} dy="0.35em" textAnchor="middle">
                    {mask ? formatNumber(tally.get(mask) ?? 0) : `${formatNumber(tally.get(0) ?? 0)} none`}
                  </text>
                );
              })}
            </>
          );
        }}
      </Chart>
    </>
  );
}
