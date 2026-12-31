import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** Chambers in one full turn, and how much wider the shell is after it. */
const PER_TURN = 8;
const GROWTH = 2.7;
const STEP = (2 * Math.PI) / PER_TURN;
const RATE = Math.log(GROWTH) / (2 * Math.PI);
const BOX = { w: 320, h: 260 };

const radius = (angle: number): number => 10 * Math.exp(RATE * angle);
const point = (angle: number, r: number): [number, number] => [r * Math.cos(angle), r * Math.sin(angle)];
const at = (angle: number, r: number): string => point(angle, r).map((n) => n.toFixed(2)).join(' ');

/** A wall between two chambers, curved the way a nautilus builds them: hollow toward the mouth. */
const wall = (angle: number, outward: boolean): string => {
  const [inner, outer] = [radius(angle - 2 * Math.PI), radius(angle)];
  const bend = `${at(angle + STEP * 0.75, inner + (outer - inner) * 0.55)}`;
  return `Q${bend} ${at(angle, outward ? outer : inner)}`;
};

/** One chamber, between the whorl inside it and the outer shell. */
function chamber(index: number): string {
  const from = index * STEP;
  const arc = (turns: number, reverse: boolean): string =>
    Array.from({ length: 9 }, (_, i) => {
      const angle = from + (STEP * (reverse ? 8 - i : i)) / 8;
      return `L${at(angle, radius(angle - turns))}`;
    }).join('');
  return `M${at(from, radius(from))}${arc(0, false)}${wall(from + STEP, false)}${arc(2 * Math.PI, true)}${wall(from, true)}Z`;
}

/** Where the little tube through the walls passes a chamber. Rounded, so server and browser agree. */
const pore = (index: number): string[] => point((index + 0.5) * STEP, radius((index + 0.5) * STEP) * 0.66).map((n) => n.toFixed(2));

const css = `
.sp-shell-chambers{display:inline-grid;justify-items:center;width:min(100%,${BOX.w}px)}
.sp-shell-chambers svg{width:100%;overflow:visible}
.sp-shell-chambers-fit,.sp-shell-chambers-turn{transition:translate var(--sp-settle),scale var(--sp-settle),rotate var(--sp-settle)}
.sp-shell-chambers-room{stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.sp-shell-chambers-missed{fill:light-dark(var(--sp-ink),var(--sp-paper))}
.sp-shell-chambers-new{animation:sp-shell-chambers-grow var(--sp-loose) both}
.sp-shell-chambers-new .sp-shell-chambers-room{animation:sp-shell-chambers-fill .9s .15s both}
.sp-shell-chambers-septum{fill:none;stroke:var(--sp-tone);stroke-width:4;stroke-linecap:round;vector-effect:non-scaling-stroke;stroke-dasharray:400;animation:sp-shell-chambers-draw 1s .2s both}
.sp-shell-chambers-count{font-size:15px;color:var(--sp-quiet);text-align:center}
.sp-shell-chambers-count b{font-size:24px;color:var(--sp-ink);font-variant-numeric:tabular-nums}
@keyframes sp-shell-chambers-grow{from{rotate:-${(360 / PER_TURN).toFixed(2)}deg;scale:${Math.exp(-RATE * STEP).toFixed(4)}}}
@keyframes sp-shell-chambers-fill{from{fill-opacity:.15}}
@keyframes sp-shell-chambers-draw{from{stroke-dashoffset:400}}
@media (prefers-reduced-motion:reduce){.sp-shell-chambers-fit,.sp-shell-chambers-turn{transition:none}.sp-shell-chambers-new,.sp-shell-chambers-septum{animation:none}.sp-shell-chambers-new .sp-shell-chambers-room{animation-delay:0s;animation-duration:.2s}}
@media (forced-colors:active){.sp-shell-chambers-room{fill:Canvas;stroke:CanvasText}.sp-shell-chambers-missed{fill:CanvasText}}
`;

export interface ShellChambersProps extends ComponentProps<'div'> {
  /** One entry for every day, oldest first: true when it was done, false when it was missed. */
  days: readonly boolean[];
  /** What the count of days in a row is called. */
  unit?: string;
}

/** A streak as a spiral shell. Each day adds a chamber a little larger than the last, and a missed day stays dark and empty. */
export function ShellChambers({ days, unit = 'days in a row', className, ...props }: ShellChambersProps) {
  const count = Math.max(1, days.length);
  const end = count * STEP;
  // The mouth always faces the same way, so the shell turns a little with every day.
  const turn = Math.PI * 0.42 - end;
  const edge = Array.from({ length: 49 }, (_, i) => {
    const angle = end - (i * 2 * Math.PI) / 48;
    return point(angle + turn, radius(angle));
  });
  const xs = edge.map(([x]) => x);
  const ys = edge.map(([, y]) => y);
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const scale = Math.min((BOX.w - 24) / (right - left), (BOX.h - 16) / (bottom - top));
  const run = days.length - 1 - days.lastIndexOf(false);
  // Chambers too small to read are left as one solid tip, so a long streak stays clean.
  let tip = 0;
  while (tip < count - 1 && radius((tip + 1) * STEP) * scale < 11) tip += 1;
  const core = Array.from({ length: 33 }, (_, i) => {
    const angle = tip * STEP - (i * 2 * Math.PI) / 32;
    return `${i ? 'L' : 'M'}${at(angle, radius(angle))}`;
  }).join('');

  return (
    <>
      <Style name="shell-chambers">{css}</Style>
      <div {...props} className={classes('sp sp-shell-chambers', className)}>
        <svg viewBox={`0 0 ${BOX.w} ${BOX.h}`} role="img" aria-label={`${run} ${unit}. ${days.filter((day) => !day).length} missed out of ${days.length}.`}>
          <g className="sp-shell-chambers-fit" style={{ translate: `${(BOX.w / 2 - ((left + right) / 2) * scale).toFixed(2)}px ${(BOX.h / 2 - ((top + bottom) / 2) * scale).toFixed(2)}px`, scale: scale.toFixed(4) }}>
            <g className="sp-shell-chambers-turn" style={{ rotate: `${((turn * 180) / Math.PI).toFixed(2)}deg` }}>
              <path className="sp-shell-chambers-room" d={`${core}Z`} style={{ fill: 'color-mix(in oklab,var(--sp-tone) 10%,var(--sp-card))' }} />
              {days.map((done, index) => {
                if (index < tip) return null;
                const last = index === days.length - 1;
                // Older chambers are paler. The newest is the full colour.
                const age = Math.max(0, 1 - (days.length - 1 - index) / 14);
                return (
                  <g key={index} className={last ? 'sp-shell-chambers-new' : undefined}>
                    <path
                      className={classes('sp-shell-chambers-room', !done && 'sp-shell-chambers-missed')}
                      d={chamber(index)}
                      style={done ? { fill: `color-mix(in oklab,var(--sp-tone) ${Math.round(10 + age * age * 62 + (index % 2) * 7)}%,var(--sp-card))` } : undefined}
                    />
                    {done && <circle cx={pore(index)[0]} cy={pore(index)[1]} r={(radius(index * STEP) * 0.04).toFixed(2)} fill="var(--sp-ink)" />}
                    {last && <path className="sp-shell-chambers-septum" d={`M${at(end, radius(end))}${wall(end, false)}`} />}
                  </g>
                );
              })}
            </g>
          </g>
        </svg>
        <p className="sp-shell-chambers-count">
          <b>{run}</b>{' '}
          {unit}
        </p>
      </div>
    </>
  );
}
