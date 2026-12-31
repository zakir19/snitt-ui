'use client';

import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { spotOn } from '../kit/pointer.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - time runs left to right in a chart
const css = `
.sp-guess-first-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:90px;margin-bottom:4px;direction:initial}
.sp-guess-first-say{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-guess-first-say b{display:block;text-wrap:balance;font-size:19px;line-height:1.3;color:var(--sp-ink)}
.sp-guess-first-again{flex:none;min-height:44px;padding:0 14px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-guess-first-again:active{scale:.96}
.sp-guess-first-known,.sp-guess-first-truth{fill:none;stroke:var(--sp-1);stroke-width:3;stroke-linejoin:round;stroke-linecap:round}
.sp-guess-first-pencil{fill:none;stroke:var(--sp-ink);stroke-linejoin:round;stroke-linecap:round}
.sp-guess-first-dot{fill:var(--sp-1);stroke:var(--sp-card);stroke-width:2}
.sp-guess-first-zone{fill:var(--sp-soft)}
.sp-guess-first-unrolled{clip-path:inset(-20px 100% -20px 0);animation:sp-guess-first-unroll 1100ms var(--sp-both) forwards}
.sp-guess-first-roll{animation:sp-guess-first-roll 1100ms var(--sp-both) both}
.sp-guess-first-gap{fill:var(--sp-8);fill-opacity:.28;animation:sp-guess-first-fade 500ms 900ms both}
.sp-guess-first-hand{transition:translate 60ms linear}
.sp-guess-first-hand[data-waiting]{animation:sp-guess-first-wait 1.8s ease-in-out 3}
.sp-guess-first-surface{position:absolute;border-radius:8px;cursor:crosshair;touch-action:pan-y}
@keyframes sp-guess-first-unroll{to{clip-path:inset(-20px -12px -20px 0)}}
@keyframes sp-guess-first-roll{0%{translate:var(--from) 0;opacity:1}88%{opacity:1}100%{translate:var(--to) 0;opacity:0}}
@keyframes sp-guess-first-fade{from{opacity:0}}
@keyframes sp-guess-first-wait{50%{transform:translate(7px,-5px)}}
@media (prefers-reduced-motion:reduce){.sp-guess-first-again,.sp-guess-first-hand{transition:none}.sp-guess-first-unrolled{animation:none;clip-path:none}.sp-guess-first-roll{display:none}.sp-guess-first-hand[data-waiting]{animation:none}}
@media (forced-colors:active){.sp-guess-first-known,.sp-guess-first-truth{stroke:Highlight}.sp-guess-first-pencil{stroke:CanvasText}}
`;

export interface GuessFirstProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'overlay' | 'margin'> {
  /** The real figures, oldest first. */
  data: readonly { name: string; value: number }[];
  /** How many of them are shown before the guess. */
  shown: number;
  /** What a value counts. */
  unit: string;
}

/** Half a line is shown and you draw the rest in pencil. When you let go, the real figures unroll over your guess and the gap between them is shaded. */
export function GuessFirst({ data, shown, unit, className, height = 230, ...props }: GuessFirstProps) {
  const hidden = data.length - shown;
  const empty = (): (number | null)[] => Array.from({ length: hidden }, () => null);
  const [guess, setGuess] = useState(empty);
  const [done, setDone] = useState(false);
  const [at, setAt] = useState(0);
  const last = useRef<[number, number]>([shown - 1, data[shown - 1]?.value ?? 0]);
  /** The stroke under way: where it began, whether it draws yet, and what was there before it. */
  const stroke = useRef<{ x: number; y: number; draws: boolean; before: (number | null)[]; last: [number, number] } | null>(null);
  /** Whether the pencil has got as far as the last value. */
  const reached = useRef(false);
  const domain = nice([0, extent(data.map(({ value }) => value))[1] * 1.15], { count: 4, zero: true });
  const clamp = (value: number): number => Math.max(domain[0], Math.min(domain[1], value));
  const drawn = guess.flatMap((value, i) => (value === null ? [] : [[shown + i, value] as const]));

  const reveal = (): void => {
    if (drawn.length) setDone(true);
  };
  const again = (): void => {
    setGuess(empty());
    setDone(false);
    reached.current = false;
    last.current = [shown - 1, data[shown - 1]?.value ?? 0];
  };
  /** Pencils in every month between where the pencil was and where it is now. */
  const sketch = (index: number, value: number): void => {
    const [fromIndex, fromValue] = last.current;
    last.current = [index, value];
    if (index === data.length - 1) reached.current = true;
    setGuess((now) =>
      now.map((old, i) => {
        const month = shown + i;
        const between = (month - fromIndex) / (index - fromIndex || 1);
        if (month === index) return value;
        return between > 0 && between < 1 ? fromValue + (value - fromValue) * between : old;
      }),
    );
  };

  const off = drawn.map(([i, value]) => ({ i, value, real: data[i]?.value ?? 0 }));
  const bias = off.reduce((sum, { value, real }) => sum + (value - real) / (real || 1), 0) / (off.length || 1);
  const worst = [...off].sort((a, b) => Math.abs(b.value - b.real) - Math.abs(a.value - a.real))[0];
  const percent = Math.round(Math.abs(bias) * 100);
  const verdict = !done
    ? [
        'Where does it go?',
        drawn.length && guess.at(-1) === null ? `Carry on to ${data.at(-1)?.name}.` : `Draw ${data[shown]?.name} to ${data.at(-1)?.name} with a finger or the mouse.`,
      ]
    : [
        percent < 5 ? 'Very close' : `You guessed ${percent}% ${bias > 0 ? 'high' : 'low'}`,
        worst ? `Furthest off in ${data[worst.i]?.name}: ${formatNumber(worst.real)} ${unit}, you drew ${formatNumber(Math.round(worst.value))}.` : '',
      ];

  const scales = (plot: Plot) => ({ x: linear([0, data.length - 1], [plot.left + 6, plot.right - 12]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="guess-first">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-guess-first', className)}
        height={height}
        margin={{ left: 40, right: 4, top: 14, bottom: 24 }}
        table={{ columns: ['Month', unit], rows: data.map(({ name, value }, i) => [name, i < shown || done ? formatNumber(value) : 'guess first']) }}
        before={() => (
          <div className="sp-guess-first-bar">
            <p className="sp-guess-first-say" role="status">
              <b>{verdict[0]}</b>
              {verdict[1]}
            </p>
            {done && (
              <button type="button" className="sp-guess-first-again" onClick={again}>
                Guess again
              </button>
            )}
          </div>
        )}
        overlay={(plot) => {
          if (done) return null;
          const { x, y } = scales(plot);
          const left = x(shown - 1);
          const draw = (event: PointerEvent<HTMLDivElement>): void => {
            const spot = spotOn(event.currentTarget, event);
            const index = Math.max(shown, Math.min(data.length - 1, Math.round(x.invert(left + spot.x))));
            setAt(index - shown);
            sketch(index, clamp(y.invert(spot.y)));
          };
          const begin = (event: PointerEvent<HTMLDivElement>): void => {
            // A finger may be on its way down the page, so it draws only once it has gone sideways. A mouse or a pen draws at once.
            const draws = event.pointerType !== 'touch';
            stroke.current = { x: event.clientX, y: event.clientY, draws, before: guess, last: last.current };
            if (!draws) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            draw(event);
          };
          const move = (event: PointerEvent<HTMLDivElement>): void => {
            const now = stroke.current;
            if (!now) return;
            if (!now.draws) {
              const across = Math.abs(event.clientX - now.x);
              const up = Math.abs(event.clientY - now.y);
              if (Math.max(across, up) < 6) return;
              if (up >= across) {
                stroke.current = null;
                return;
              }
              now.draws = true;
              event.currentTarget.setPointerCapture(event.pointerId);
            }
            draw(event);
          };
          const lift = (): void => {
            const isDrawn = stroke.current?.draws;
            stroke.current = null;
            // Lifting short of the end keeps the line, to be carried on.
            if (isDrawn && reached.current) setDone(true);
          };
          /** The browser took the gesture to scroll with: what it drew was never meant. */
          const drop = (): void => {
            const now = stroke.current;
            stroke.current = null;
            if (!now?.draws) return;
            last.current = now.last;
            reached.current = now.before.at(-1) != null;
            setGuess(now.before);
          };
          const keys = (event: KeyboardEvent): void => {
            if (event.key === 'Enter') return reveal();
            const side = { ArrowLeft: -1, ArrowRight: 1 }[event.key] ?? 0;
            const rise = { ArrowUp: 1, ArrowDown: -1 }[event.key] ?? 0;
            if (!side && !rise) return;
            event.preventDefault();
            const next = Math.max(0, Math.min(hidden - 1, at + side));
            const from = guess[next] ?? guess[at] ?? data[shown - 1]?.value ?? 0;
            setAt(next);
            sketch(shown + next, clamp(from + rise * (domain[1] / 40)));
          };
          return (
            <div
              className="sp-guess-first-surface"
              data-grab=""
              role="slider"
              tabIndex={0}
              aria-label="Your guess. Left and right choose the month, up and down draw, Enter shows the real figures"
              aria-valuemin={domain[0]}
              aria-valuemax={domain[1]}
              aria-valuenow={Math.round(guess[at] ?? 0)}
              aria-valuetext={`${data[shown + at]?.name}: ${guess[at] == null ? 'not drawn' : `${formatNumber(Math.round(guess[at] ?? 0))} ${unit}`}`}
              style={{ left, top: 0, width: plot.right - left, height: plot.bottom }}
              onPointerDown={begin}
              onPointerMove={move}
              onPointerUp={lift}
              onPointerCancel={drop}
              onKeyDown={keys}
            />
          );
        }}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const point = (i: number, value: number): Point => [x(i), y(value)];
          const known = data.slice(0, shown).map(({ value }, i) => point(i, value));
          const start = known.at(-1) ?? [0, 0];
          const pencil = [start, ...drawn.map(([i, value]) => point(i, value))];
          const truth = [start, ...data.slice(shown).map(({ value }, i) => point(shown + i, value))];
          const tip = pencil[drawn.length ? drawn.findIndex(([i]) => i === shown + at) + 1 : 0] ?? pencil.at(-1) ?? start;
          const real = [start, ...off.map(({ i, real }) => point(i, real))];
          return (
            <>
              <rect className="sp-guess-first-zone" x={start[0]} y={plot.top - 8} width={plot.right - start[0]} height={plot.bottom - plot.top + 8} rx="8" />
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={data.map(({ name }, i) => ({ at: x(i), label: name }))} />
              {done && <path className="sp-guess-first-gap" d={`${line(pencil)}L${[...real].reverse().map(([px, py]) => `${px} ${py}`).join('L')}Z`} />}
              {/* Two passes of a thin lead, never quite on top of each other. */}
              <path className="sp-guess-first-pencil" d={line(pencil)} strokeWidth="1.8" />
              <path className="sp-guess-first-pencil" d={line(pencil.map(([px, py], i) => [px, py + (i ? (i % 2 ? 1.6 : -1.2) : 0)]))} strokeWidth="0.8" />
              <path className="sp-guess-first-known" d={line(known)} />
              <circle className="sp-guess-first-dot" cx={start[0]} cy={start[1]} r="5" />
              {done ? (
                <>
                  <g className="sp-guess-first-unrolled">
                    <path className="sp-guess-first-truth" d={line(truth)} />
                    <circle className="sp-guess-first-dot" cx={truth.at(-1)?.[0]} cy={truth.at(-1)?.[1]} r="5" />
                  </g>
                  <g className="sp-guess-first-roll" style={vars({ '--from': `${start[0]}px`, '--to': `${plot.right}px` })}>
                    <rect x="-7" y={plot.top - 8} width="14" height={plot.bottom - plot.top + 8} rx="7" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="1.5" />
                    <line x1="-2" x2="-2" y1={plot.top} y2={plot.bottom - 8} stroke="var(--sp-edge)" />
                  </g>
                </>
              ) : (
                <g className="sp-guess-first-hand" style={{ translate: `${tip[0]}px ${tip[1]}px` }}>
                  <g data-waiting={drawn.length ? undefined : ''} className="sp-guess-first-hand">
                    <path d="M0 0L4 -11L22 -31Q25 -34 29 -30Q33 -26 30 -23L11 -4Z" fill="var(--sp-2)" stroke="var(--sp-ink)" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M0 0L4 -11L11 -4Z" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M0 0L1.6 -4.4L4.4 -1.6Z" fill="var(--sp-ink)" />
                  </g>
                </g>
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
