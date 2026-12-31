'use client';

import { Chart, Key, type ChartProps, type Plot } from '../kit/chart.tsx';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
@property --sp-wire-birds-n{syntax:'<integer>';inherits:false;initial-value:0}
.sp-wire-birds-key{margin-bottom:4px;direction:initial}
.sp-wire-birds-wire{fill:none;stroke:var(--sp-ink);stroke-width:1.5}
.sp-wire-birds-pole{stroke:var(--sp-edge);stroke-width:4;stroke-linecap:round}
.sp-wire-birds-stretch{fill:var(--sp-tone-soft)}
.sp-wire-birds-bird{transition:translate var(--sp-move) var(--d)}
.sp-wire-birds-land{animation:sp-wire-birds-land var(--sp-loose) var(--in) both}
.sp-wire-birds-hop{animation:sp-wire-birds-settle 380ms var(--d)}
.sp-wire-birds-bird[data-up] .sp-wire-birds-hop{animation:sp-wire-birds-hop 380ms var(--d)}
.sp-wire-birds-shape{fill:var(--c);stroke:var(--sp-card);stroke-width:.8}
.sp-wire-birds-shape circle{fill:var(--sp-card);stroke:none}
.sp-wire-birds-count{position:absolute;top:0;left:0;margin-top:-9px;font-size:12px;font-weight:700;line-height:18px;white-space:nowrap;pointer-events:none;transition:--sp-wire-birds-n var(--t) linear 340ms;--sp-wire-birds-n:var(--all);counter-reset:sp-wire-birds var(--sp-wire-birds-n);animation:sp-wire-birds-in 180ms 340ms both}
.sp-wire-birds-count::after{content:' ' counter(sp-wire-birds)}
@starting-style{.sp-wire-birds-count{--sp-wire-birds-n:0}}
@keyframes sp-wire-birds-land{from{translate:-14px -70px;opacity:0}30%{opacity:1}}
@keyframes sp-wire-birds-hop{45%{translate:0 -16px;rotate:-14deg}}
@keyframes sp-wire-birds-settle{50%{translate:0 -10px;rotate:10deg}}
@keyframes sp-wire-birds-in{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-wire-birds-bird{transition:none}.sp-wire-birds-land,.sp-wire-birds-hop,.sp-wire-birds-bird[data-up] .sp-wire-birds-hop{animation:none}.sp-wire-birds-count{transition:none}}
@media (forced-colors:active){.sp-wire-birds-shape{fill:CanvasText}}
`;

export interface WireBirdsProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** Up to three kinds of event. */
  kinds: readonly string[];
  /** One entry per day: the kind of each event, as its place in `kinds`. */
  days: readonly { name: string; events: readonly number[] }[];
  /** How many days hang on one wire. */
  per?: number;
}

/** A body with a head, a forked tail and two legs, standing on 0, 0 and facing right. */
const BIRD = 'M5.5-11.5a3.2 3.2 0 0 0-3.1 2.4C-1-9-4-7-5.5-4L-10-.5l4.5-.8C-3 .2 .5 .2 3-2c2-1.8 2.8-3.8 2.8-5.3L9-8.3 5.9-9.6a3 3 0 0 0-.4-1.900ZM-1-1.500V1h1.200v-2.500ZM2-2V1h1.200V-2.600Z';
/** How far apart birds sit when the wire is full. */
const GAP = 13;
/** Between the rows the birds hop into. */
const ROW = 22;
const HOP = 14.5;

/** Events as birds on a wire of dates. Point at a stretch and they hop into rows by kind and count off. */
export function WireBirds({ kinds, days, per = 5, className, height = 340, ...props }: WireBirdsProps) {
  const wires = Math.ceil(days.length / per);
  const layout = (plot: Plot) => {
    const step = (plot.right - plot.left) / per;
    const rise = (plot.bottom - plot.top) / wires;
    const base = (wire: number): number => plot.top + rise * (wire + 1) - 30;
    const birds = days.flatMap(({ events }, day) =>
      events.map((kind, index) => ({ key: `${day}.${index}`, day, kind, wire: Math.floor(day / per), x: plot.left + step * ((day % per) + 0.5) + (index - (events.length - 1) / 2) * GAP })),
    );
    // Crowded days push their neighbours along the wire, half to each side.
    for (let wire = 0; wire < wires; wire += 1) {
      const row = birds.filter((bird) => bird.wire === wire);
      const right = row.map((bird) => bird.x);
      const left = [...right];
      for (let index = 1; index < row.length; index += 1) right[index] = Math.max(right[index] ?? 0, (right[index - 1] ?? 0) + GAP);
      for (let index = row.length - 2; index >= 0; index -= 1) left[index] = Math.min(left[index] ?? 0, (left[index + 1] ?? 0) - GAP);
      row.forEach((bird, index) => (bird.x = Math.max(plot.left + 6, Math.min(plot.right - 6, ((right[index] ?? 0) + (left[index] ?? 0)) / 2))));
    }
    /** The wire hangs, and it hangs lower where many birds sit. */
    const sag = (wire: number, x: number): number =>
      base(wire) + 7 * Math.sin((Math.PI * (x - plot.left)) / (plot.right - plot.left)) + birds.reduce((sum, bird) => (bird.wire === wire ? sum + 0.55 * Math.exp(-(((x - bird.x) / 26) ** 2)) : sum), 0);
    return { step, base, birds, sag };
  };

  /** The days that are counted together: the one pointed at and its neighbours on the same wire. */
  const stretch = (day: number): [from: number, to: number] => {
    const first = Math.floor(day / per) * per;
    const from = Math.max(first, Math.min(day - 1, first + per - 3));
    return [from, Math.min(days.length - 1, from + 2)];
  };
  /** Where the rows start: inside the stretch, pulled back when they and their names would not fit. */
  const rowStart = (plot: Plot, from: number, counts: readonly number[]): number =>
    Math.max(plot.left + 14, Math.min(plot.left + layout(plot).step * (from % per) + 16, plot.right - Math.max(...counts) * HOP - 82));
  const tally = (from: number, to: number): number[] => kinds.map((_, kind) => days.slice(from, to + 1).reduce((sum, { events }) => sum + events.filter((event) => event === kind).length, 0));

  return (
    <>
      <Style name="wire-birds">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-wire-birds', className)}
        height={height}
        margin={{ left: 8, right: 8, top: 0, bottom: 8 }}
        table={{ columns: ['Day', ...kinds], rows: days.map(({ name, events }) => [name, ...kinds.map((_, kind) => events.filter((event) => event === kind).length)]) }}
        before={() => (
          <div className="sp-wire-birds-key">
            <Key items={kinds.map((name, index) => ({ name, color: `var(--sp-${index + 1})` }))} />
          </div>
        )}
        explore={(plot) => {
          const { step, base, sag } = layout(plot);
          return {
            count: days.length,
            at: (day) => [plot.left + step * ((day % per) + 0.5), sag(Math.floor(day / per), plot.left + step * ((day % per) + 0.5))],
            find: (x, y) => {
              const wire = Math.max(0, Math.min(wires - 1, days.length ? Math.round((y - base(0) + 20) / (base(1) - base(0))) : 0));
              return Math.min(days.length - 1, wire * per + Math.max(0, Math.min(per - 1, Math.floor((x - plot.left) / step))));
            },
            text: (day) => {
              const [from, to] = stretch(day);
              return `${days[from]?.name} to ${days[to]?.name}: ${tally(from, to).map((count, kind) => `${count} ${kinds[kind]}`).join(', ')}`;
            },
            tip: () => null,
          };
        }}
        overlay={(plot) => {
          if (plot.active === null) return null;
          const { base } = layout(plot);
          const [from, to] = stretch(plot.active);
          const counts = tally(from, to);
          const start = rowStart(plot, from, counts);
          return counts.map((count, kind) => {
            const x = start + count * HOP;
            return (
              <span
                key={`${from}.${kind}`}
                className="sp-wire-birds-count"
                aria-hidden="true"
                style={{ translate: `${x}px ${base(Math.floor(from / per)) - 34 - (counts.length - 1 - kind) * ROW}px`, ...vars({ '--all': count, '--t': `${count * 45}ms` }) }}
              >
                {kinds[kind]}
              </span>
            );
          });
        }}
      >
        {(plot) => {
          const { step, base, birds, sag } = layout(plot);
          const picked = plot.active === null ? null : stretch(plot.active);
          const rows = kinds.map(() => 0);
          const start = picked ? rowStart(plot, picked[0], tally(...picked)) : 0;
          return (
            <>
              {picked && (
                <rect className="sp-wire-birds-stretch" x={plot.left + step * (picked[0] % per)} y={base(Math.floor(picked[0] / per)) - ROW * kinds.length - 24} width={step * (picked[1] - picked[0] + 1)} height={ROW * kinds.length + 38} rx={10} />
              )}
              {Array.from({ length: wires }, (_, wire) => (
                <g key={wire}>
                  <line className="sp-wire-birds-pole" x1={plot.left - 4} x2={plot.left - 4} y1={base(wire) - 8} y2={base(wire) + 14} />
                  <line className="sp-wire-birds-pole" x1={plot.right + 4} x2={plot.right + 4} y1={base(wire) - 8} y2={base(wire) + 14} />
                  <path
                    className="sp-wire-birds-wire"
                    d={Array.from({ length: 61 }, (_, index) => {
                      const x = plot.left - 4 + ((plot.right - plot.left + 8) * index) / 60;
                      return `${index ? 'L' : 'M'}${x.toFixed(1)} ${sag(wire, Math.max(plot.left, Math.min(plot.right, x))).toFixed(1)}`;
                    }).join('')}
                  />
                </g>
              ))}
              <g className="sp-axis" textAnchor="middle">
                {days.map(({ name }, day) => (
                  <text key={name} x={plot.left + step * ((day % per) + 0.5)} y={base(Math.floor(day / per)) + 32}>
                    {name}
                  </text>
                ))}
              </g>
              {birds.map((bird, index) => {
                const up = picked !== null && bird.day >= picked[0] && bird.day <= picked[1];
                const rank = up ? (rows[bird.kind] = (rows[bird.kind] ?? 0) + 1) - 1 : 0;
                const x = up ? start + rank * HOP : bird.x;
                const y = up ? base(bird.wire) - 26 - (kinds.length - 1 - bird.kind) * ROW : sag(bird.wire, bird.x);
                return (
                  <g key={bird.key} className="sp-wire-birds-bird" data-up={up || undefined} style={{ translate: `${x.toFixed(1)}px ${y.toFixed(1)}px`, ...vars({ '--d': `${up ? rank * 45 : 0}ms`, '--c': `var(--sp-${bird.kind + 1})` }) }}>
                    <g className="sp-wire-birds-land" style={vars({ '--in': `${index * 16}ms` })}>
                      <g className="sp-wire-birds-hop">
                        <g className="sp-wire-birds-shape" transform={hash(index, 7) > 0.7 && !up ? 'scale(-1.45 1.45)' : 'scale(1.45)'}>
                          <path d={BIRD} />
                          <circle cx="5.600" cy="-8.800" r=".8" />
                        </g>
                      </g>
                    </g>
                  </g>
                );
              })}
            </>
          );
        }}
      </Chart>
    </>
  );
}
