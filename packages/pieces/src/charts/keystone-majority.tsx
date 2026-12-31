'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, useTween, type Plot } from '../kit/chart.tsx';
import { onCircle, ring } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-keystone-majority-head{min-height:64px}
.sp-keystone-majority-head b{display:block;font-size:26px;line-height:1.2;letter-spacing:-.02em}
.sp-keystone-majority-head span{font-size:13px;color:var(--sp-quiet)}
.sp-keystone-majority-ground{fill:var(--sp-ink)}
.sp-keystone-majority-ghost{fill:none;stroke:var(--sp-edge);stroke-width:1.500;stroke-dasharray:4 5}
.sp-keystone-majority-block{transition:opacity 160ms,translate var(--sp-loose)}
.sp-keystone-majority-block[data-out]{opacity:0;translate:0 -46px;transition:opacity 140ms,translate 200ms ease-in}
.sp-keystone-majority-course{transition:rotate 560ms cubic-bezier(.55,0,.7,1.6) var(--d),translate 560ms cubic-bezier(.55,0,.7,1.6) var(--d)}
.sp-keystone-majority[data-holds] .sp-keystone-majority-course{transition:rotate var(--sp-pop),translate var(--sp-pop)}
.sp-keystone-majority-stone{fill:var(--c);stroke:var(--sp-card);stroke-width:2;stroke-linejoin:round}
.sp-keystone-majority-key{fill:var(--sp-ink);stroke:var(--sp-card);stroke-width:2;stroke-linejoin:round;transition:translate 260ms ease-in,opacity 120ms}
.sp-keystone-majority-key[data-out]{translate:0 -54px;opacity:0}
.sp-keystone-majority[data-holds] .sp-keystone-majority-key{transition:translate 460ms cubic-bezier(.5,0,.7,1.6) 260ms,opacity 100ms 260ms}
.sp-keystone-majority[data-holds] .sp-keystone-majority-arch{animation:sp-keystone-majority-jolt 320ms 640ms}
.sp-keystone-majority-list{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:10px}
.sp-keystone-majority-party{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;border-radius:10px;box-shadow:inset 0 0 0 1.500px var(--sp-edge);font-size:13px;font-weight:600;transition:background-color 140ms,color 140ms,box-shadow 140ms,scale var(--sp-press)}
.sp-keystone-majority-party:active{scale:.95}
.sp-keystone-majority-party[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper);box-shadow:none}
.sp-keystone-majority-party i{width:12px;height:12px;border-radius:3px;background:var(--c)}
@keyframes sp-keystone-majority-jolt{35%{translate:0 4px}70%{translate:0 -1px}}
@media (prefers-reduced-motion:reduce){.sp-keystone-majority :is(.sp-keystone-majority-course,.sp-keystone-majority-block,.sp-keystone-majority-key){transition:opacity 150ms}.sp-keystone-majority[data-holds] .sp-keystone-majority-arch{animation:none}}
@media (forced-colors:active){.sp-keystone-majority-stone{fill:CanvasText;stroke:Canvas}.sp-keystone-majority-key{fill:Highlight}.sp-keystone-majority-party i{forced-color-adjust:none}}
`;

export interface KeystoneMajorityProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** One entry per party. */
  parties: readonly { name: string; seats: number }[];
  /** Which parties are in the coalition at first, by name. */
  defaultCoalition?: readonly string[];
}

/** How many seats one stone joint stands for. */
const COURSE = 4;

/** Parties are blocks of an arch, built up from both sides. With a majority the keystone drops in and it stands, short of one it slumps. */
export function KeystoneMajority({ label, parties, defaultCoalition = [], className, ...props }: KeystoneMajorityProps) {
  const [chosen, setChosen] = useState<readonly string[]>(defaultCoalition);
  const total = parties.reduce((sum, { seats }) => sum + seats, 0);
  const needed = Math.floor(total / 2) + 1;
  const seats = chosen.reduce((sum, name) => sum + (parties.find((party) => party.name === name)?.seats ?? 0), 0);
  const holds = seats >= needed;
  const toggle = (name: string): void => setChosen((now) => (now.includes(name) ? now.filter((item) => item !== name) : [...now, name]));
  // Half a circle is exactly a majority. Whatever is over goes on top as spare seats.
  const unit = 0.5 / Math.max(needed, seats);

  // Each new party goes on the side that is lower.
  const sides = [0, 0];
  const places = new Map<string, { side: number; from: number; size: number }>();
  for (const name of chosen) {
    const size = (parties.find((party) => party.name === name)?.seats ?? 0) * unit;
    const side = (sides[0] ?? 0) <= (sides[1] ?? 0) ? 0 : 1;
    places.set(name, { side, from: sides[side] ?? 0, size });
    sides[side] = (sides[side] ?? 0) + size;
  }

  // Where each party stands, or would land, as a start and a size along its half.
  const goals = parties.map(({ name, seats: own }, index) => places.get(name) ?? { side: index % 2, from: sides[index % 2] ?? 0, size: own * unit });
  const along = useTween(goals.flatMap(({ from, size }) => [from, size]), { bounce: 0, duration: 420 });

  const layout = (plot: Plot) => {
    const outer = Math.min((plot.right - plot.left) / 2 - 4, plot.bottom - plot.top - 26);
    return { outer, inner: outer * 0.66, cx: plot.width / 2, cy: plot.bottom };
  };

  return (
    <>
      <Style name="keystone-majority">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-keystone-majority', className)}
        data-holds={holds || undefined}
        height={230}
        margin={{ left: 8, right: 8, top: 4, bottom: 14 }}
        table={{ columns: ['Party', 'Seats', 'In the coalition'], rows: parties.map(({ name, seats: own }) => [name, own, chosen.includes(name) ? 'yes' : 'no']) }}
        before={() => (
          <p className="sp-keystone-majority-head" role="status">
            <b>{holds ? 'The arch holds' : `${needed - seats} ${needed - seats === 1 ? 'seat' : 'seats'} short`}</b>
            <span>{`${seats} of ${total} seats, ${needed} needed${seats > needed ? `, ${seats - needed} to spare` : ''}`}</span>
          </p>
        )}
        after={() => (
          <div className="sp-keystone-majority-list" role="group" aria-label="Coalition">
            {parties.map(({ name, seats: own }, index) => (
              <button key={name} type="button" className="sp-keystone-majority-party" aria-pressed={chosen.includes(name)} onClick={() => toggle(name)} style={vars({ '--c': `var(--sp-${index + 1})` })}>
                <i />
                {`${name} ${own}`}
              </button>
            ))}
          </div>
        )}
      >
        {(plot) => {
          const { outer, inner, cx, cy } = layout(plot);
          const middle = (inner + outer) / 2;
          const slump = holds ? 0 : Math.min(1, 0.75 + (needed - seats) / needed);
          return (
            <g className="sp-keystone-majority-arch">
              <path className="sp-keystone-majority-ghost" transform={`translate(${cx} ${cy})`} d={ring(-0.25, 0.25, inner, outer)} />
              {parties.map(({ name, seats: own }, index) => {
                const side = goals[index]?.side ?? 0;
                const way = side ? -1 : 1;
                const from = along[index * 2] ?? 0;
                const size = along[index * 2 + 1] ?? 0;
                const courses = Math.max(1, Math.round(own / COURSE));
                return (
                  <g key={name} className="sp-keystone-majority-block" data-out={!places.has(name) || undefined} style={vars({ '--c': `var(--sp-${index + 1})` })}>
                    {Array.from({ length: courses }, (_, stone) => {
                      const a = from + (size * stone) / courses;
                      const b = from + (size * (stone + 1)) / courses;
                      // Counted from the foot of its own half.
                      const [start, end] = side ? [0.25 - b, 0.25 - a] : [a - 0.25, b - 0.25];
                      // Nothing under it on the far side: the higher a stone sits, the further it sags and tips.
                      const high = Math.min(1, (a + b) / 2 / Math.max(0.01, sides[side] ?? 0)) ** 2;
                      const [mx, my] = onCircle((start + end) / 2, middle);
                      return (
                        <g
                          key={stone}
                          className="sp-keystone-majority-course"
                          style={{
                            rotate: `${(way * slump * high * high * 44).toFixed(2)}deg`,
                            translate: `${(way * slump * high * 7).toFixed(2)}px ${(slump * high * outer * 0.26).toFixed(2)}px`,
                            transformOrigin: `${(cx + mx).toFixed(2)}px ${(cy + my).toFixed(2)}px`,
                            ...vars({ '--d': `${(courses - stone) * 25}ms` }),
                          }}
                        >
                          <path className="sp-keystone-majority-stone" transform={`translate(${cx} ${cy})`} d={ring(start, end, inner, outer)} />
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              <path
                className="sp-keystone-majority-key"
                data-out={!holds || undefined}
                transform={`translate(${cx} ${cy})`}
                d={`M${onCircle(-0.03, outer + 18).map((v) => v.toFixed(2)).join(' ')}L${onCircle(0.03, outer + 18).map((v) => v.toFixed(2)).join(' ')}L${onCircle(0.017, inner + 10).map((v) => v.toFixed(2)).join(' ')}L${onCircle(-0.017, inner + 10).map((v) => v.toFixed(2)).join(' ')}Z`}
              />
              <rect className="sp-keystone-majority-ground" x={cx - outer - 10} y={cy} width={outer - inner + 20} height={7} rx={2} />
              <rect className="sp-keystone-majority-ground" x={cx + inner - 10} y={cy} width={outer - inner + 20} height={7} rx={2} />
            </g>
          );
        }}
      </Chart>
    </>
  );
}
