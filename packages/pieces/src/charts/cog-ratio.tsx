'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { spotOn } from '../kit/pointer.ts';
import { formatNumber } from '../kit/scale.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its sides are sides
const css = `
.sp-cog-ratio-head{min-height:62px;text-align:center}
.sp-cog-ratio-head b{display:block;font-size:28px;line-height:1.2;letter-spacing:-.02em}
.sp-cog-ratio-head span{font-size:13px;color:var(--sp-quiet)}
.sp-cog-ratio-wheel{fill:var(--c);stroke:var(--c);stroke-width:1.500;stroke-linejoin:round}
.sp-cog-ratio-hole{fill:var(--sp-paper)}
.sp-cog-ratio-hub{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-cog-ratio-pin{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-cog-ratio .sp-cog-ratio-value{font-size:14px;font-weight:800}
.sp-cog-ratio .sp-cog-ratio-name{font-size:13px;font-weight:600}
.sp-cog-ratio-track{fill:none;stroke:var(--sp-line);stroke-width:9}
.sp-cog-ratio-count{fill:none;stroke:var(--c);stroke-width:9}
.sp-cog-ratio-grip{position:absolute;border-radius:50%;cursor:grab;touch-action:none}
.sp-cog-ratio-grip:active{cursor:grabbing}
.sp-cog-ratio-turn{display:block;min-height:40px;margin:10px auto 0;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-cog-ratio-turn:active{scale:.96}
@media (prefers-reduced-motion:reduce){.sp-cog-ratio-turn{transition:none}}
@media (forced-colors:active){.sp-cog-ratio-wheel,.sp-cog-ratio-count{forced-color-adjust:none}.sp-cog-ratio-turn{border:1px solid}}
`;

export interface CogRatioProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** The larger amount and the smaller one. Teeth are in proportion to them. */
  values: readonly [{ name: string; value: number }, { name: string; value: number }];
}

const TEETH = 42;

/** The outline of a gear with `teeth` teeth of size `m`, one of them pointing right. */
function gear(teeth: number, m: number): string {
  const pitch = (teeth * m) / 2;
  const points = Array.from({ length: teeth }, (_, tooth) =>
    ([[-0.33, -1.1], [-0.15, 0.9], [0.15, 0.9], [0.33, -1.1]] as const).map(([turn, lift]) => {
      const angle = ((tooth + turn) / teeth) * 2 * Math.PI;
      const r = pitch + lift * m;
      return `${(Math.cos(angle) * r).toFixed(2)} ${(Math.sin(angle) * r).toFixed(2)}`;
    }),
  );
  return `M${points.flat().join('L')}Z`;
}

/** Two amounts as two meshed gears with teeth in proportion. Turn the big one once and count how often the small one goes round. */
export function CogRatio({ label, values, className, ...props }: CogRatioProps) {
  const [big, small] = values;
  const ratio = big.value / (small.value || 1);
  const smallTeeth = Math.max(8, Math.round(TEETH / ratio));
  const [turn, setTurn] = useState(0);
  const [goal, setGoal] = useState(0);
  const spring = useRef(createSpring(0, { bounce: 0, duration: 1900 }, 0.0005));
  const root = useRef<HTMLDivElement>(null);
  const held = useRef<number | null>(null);
  const wake = useFrame(root, (frame) => {
    setTurn(spring.current.step(frame));
    return !spring.current.resting;
  });

  /** By hand it follows at once. */
  const set = (next: number): void => {
    const to = Math.max(0, Math.min(1, next));
    spring.current.set(to);
    setTurn(to);
    setGoal(to);
  };
  const wind = (to: number): void => {
    spring.current.target = to;
    setGoal(to);
    wake();
  };

  const layout = (plot: Plot) => {
    const m = Math.min(6.4, (plot.width - 8) / (TEETH + smallTeeth + 2.6));
    const r = (TEETH * m) / 2;
    const s = (smallTeeth * m) / 2;
    const left = (plot.width - 2 * (r + s) - 2 * m) / 2;
    const cx = left + r + m;
    const cy = r + m + 4;
    return { m, r, s, cx, cy, sx: cx + r + s };
  };

  const angleAt = (event: PointerEvent<HTMLElement>): number => {
    const { x, y } = spotOn(event.currentTarget, event);
    return Math.atan2(y - event.currentTarget.offsetHeight / 2, x - event.currentTarget.offsetWidth / 2) / (2 * Math.PI);
  };
  const down = (event: PointerEvent<HTMLButtonElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = angleAt(event);
  };
  const move = (event: PointerEvent<HTMLButtonElement>): void => {
    if (held.current === null) return;
    const now = angleAt(event);
    // The short way round, so crossing nine o'clock is not a whole turn back.
    const by = ((now - held.current + 1.5) % 1) - 0.5;
    held.current = now;
    set(spring.current.value + by);
  };
  const key = (event: KeyboardEvent): void => {
    const to = { ArrowRight: goal + 1 / 12, ArrowUp: goal + 1 / 12, ArrowLeft: goal - 1 / 12, ArrowDown: goal - 1 / 12, Home: 0, End: 1 }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    wind(Math.max(0, Math.min(1, to)));
  };

  const spins = turn * ratio;
  const written = formatNumber(ratio, { maximumFractionDigits: 2 });
  const said = `One turn of ${big.name} turns ${small.name} ${written} times`;

  return (
    <div ref={root}>
      <Style name="cog-ratio">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-cog-ratio', className)}
        height={326}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        table={{ columns: ['Name', 'Amount', 'Turns per turn of the larger'], rows: [[big.name, formatNumber(big.value), '1'], [small.name, formatNumber(small.value), written]] }}
        before={() => (
          <p className="sp-cog-ratio-head">
            <b>{`${small.name}: ${formatNumber(spins, { maximumFractionDigits: 1, minimumFractionDigits: 1 })} turns`}</b>
            <span>{turn > 0.999 ? said : `Turn ${big.name} once and count ${small.name}`}</span>
          </p>
        )}
        overlay={(plot) => {
          const { r, cx, cy } = layout(plot);
          return (
            <button
              type="button"
              className="sp-cog-ratio-grip"
              role="slider"
              aria-label={`Turn ${big.name}`}
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(goal * 360)}
              aria-valuetext={`${formatNumber(goal, { maximumFractionDigits: 2 })} turns, ${small.name} ${formatNumber(goal * ratio, { maximumFractionDigits: 2 })} turns`}
              style={{ left: cx - r, top: cy - r, width: 2 * r, height: 2 * r }}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={() => (held.current = null)}
              onPointerCancel={() => (held.current = null)}
              onKeyDown={key}
            />
          );
        }}
        after={() => (
          <button type="button" className="sp-cog-ratio-turn" onClick={() => wind(goal > 0.5 ? 0 : 1)}>
            {goal > 0.5 ? 'Wind back' : 'Turn once'}
          </button>
        )}
      >
        {(plot) => {
          const { m, r, s, cx, cy, sx } = layout(plot);
          // The small wheel starts with a gap where the big one has a tooth.
          const smallAngle = 180 + 180 / smallTeeth - turn * 360 * (TEETH / smallTeeth);
          const wheels = [
            { ...big, x: cx, radius: r, teeth: TEETH, angle: turn * 360, color: 'var(--sp-1)' },
            { ...small, x: sx, radius: s, teeth: smallTeeth, angle: smallAngle, color: 'var(--sp-8)' },
          ];
          const tally = Math.ceil(ratio - 1e-6);
          const dot = Math.min(16, (plot.width - 20) / tally / 2.8);
          return (
            <>
              {wheels.map((wheel, index) => {
                const hub = Math.max(6, Math.min(16, wheel.radius * 0.14));
                const spokes = wheel.radius > 60;
                return (
                  <g key={index} transform={`translate(${wheel.x.toFixed(2)} ${cy.toFixed(2)})`} style={{ ['--c' as string]: wheel.color }}>
                    <g transform={`rotate(${wheel.angle.toFixed(2)})`}>
                      <path className="sp-cog-ratio-wheel" d={gear(wheel.teeth, m)} />
                      {spokes &&
                        [0, 1, 2, 3, 4].map((hole) => (
                          <circle key={hole} className="sp-cog-ratio-hole" cx={(Math.cos((hole * 2 * Math.PI) / 5 + 0.6) * wheel.radius * 0.62).toFixed(2)} cy={(Math.sin((hole * 2 * Math.PI) / 5 + 0.6) * wheel.radius * 0.62).toFixed(2)} r={(wheel.radius * 0.2).toFixed(2)} />
                        ))}
                      {/* One pin, so a full turn can be seen. */}
                      <circle className="sp-cog-ratio-pin" cx={0} cy={-(wheel.radius - 2 * m - 1).toFixed(2)} r={Math.max(3.5, m * 0.8)} />
                    </g>
                    <circle className="sp-cog-ratio-hub" r={hub} />
                    <text className="sp-cog-ratio-name" y={wheel.radius + m + 20} textAnchor="middle">
                      {wheel.name}
                    </text>
                    <text className="sp-cog-ratio-value" y={wheel.radius + m + 39} textAnchor="middle">
                      {formatNumber(wheel.value)}
                    </text>
                  </g>
                );
              })}
              {Array.from({ length: tally }, (_, index) => {
                // Each ring is one turn of the small wheel, and the last may be only part of one.
                const size = Math.min(1, ratio - index);
                const filled = Math.max(0, Math.min(size, spins - index));
                const round = 2 * Math.PI * dot * 0.7;
                return (
                  <g key={index} transform={`translate(${(plot.width / 2 + (index - (tally - 1) / 2) * dot * 2.6).toFixed(2)} ${plot.height - dot - 2}) rotate(-90)`} style={{ ['--c' as string]: 'var(--sp-8)' }}>
                    <circle className="sp-cog-ratio-track" r={(dot * 0.7).toFixed(2)} strokeDasharray={`${(size * round).toFixed(2)} ${round.toFixed(2)}`} />
                    {filled > 0.005 && <circle className="sp-cog-ratio-count" r={(dot * 0.7).toFixed(2)} strokeDasharray={`${(filled * round).toFixed(2)} ${round.toFixed(2)}`} />}
                  </g>
                );
              })}
            </>
          );
        }}
      </Chart>
    </div>
  );
}
