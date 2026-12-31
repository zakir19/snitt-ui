'use client';

import { useId, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-roped-bands';
const [WIDE, HIGH, THUMB] = [288, 200, 36];
/** How much of a pull reaches the next band along the rope. */
const SHARE = 0.52;

const clamp = (value: number): number => Math.min(100, Math.max(0, value));
const rise = (value: number): number => THUMB / 2 + (1 - value / 100) * (HIGH - THUMB);
const column = (index: number, count: number): number => ((index + 0.5) * WIDE) / count;

/** One curve from bolt to bolt through every knot. A pinned knot breaks it: the rope arrives and leaves straight. */
function rope(values: readonly number[], pins: readonly boolean[]): string {
  const points = [[2, rise(50)], ...values.map((value, index) => [column(index, values.length), rise(value)]), [WIDE - 2, rise(50)]] as [number, number][];
  const slope = (at: number, to: number): [number, number] => {
    const [here, before, after] = [points[at], points[at - 1] ?? points[at], points[at + 1] ?? points[at]] as [number, number][];
    if (pins[at - 1]) return [((points[to]![0] - here![0]) / 3) * (to > at ? 1 : -1), ((points[to]![1] - here![1]) / 3) * (to > at ? 1 : -1)];
    return [(after![0] - before![0]) / 6, (after![1] - before![1]) / 6];
  };
  return points.slice(1).reduce((path, [x, y], index) => {
    const [fromX, fromY] = points[index]!;
    const [out, into] = [slope(index, index + 1), slope(index + 1, index)];
    return `${path}C${(fromX + out[0]).toFixed(1)} ${(fromY + out[1]).toFixed(1)} ${(x - into[0]).toFixed(1)} ${(y - into[1]).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }, `M2 ${rise(50)}`);
}

// lint-ok: physical - an equaliser runs from low to high in every language
const css = `
${me}{display:grid;gap:2px;width:${WIDE}px;direction:ltr}
${me} legend,${me}-title{font-weight:600;text-align:center}
${me}-stage{position:relative;height:${HIGH}px}
${me}-stage svg{position:absolute;inset:0;overflow:visible;pointer-events:none}
${me} input{position:absolute;top:0;width:44px;height:${HIGH}px;translate:-22px 0;writing-mode:vertical-lr;direction:rtl;appearance:none;touch-action:none;border-radius:12px}
${me} input::-webkit-slider-thumb{appearance:none;width:44px;height:${THUMB}px;cursor:grab}
${me} input::-moz-range-thumb{width:44px;height:${THUMB}px;border:0;background:none;cursor:grab}
${me} input::-moz-range-track{background:none}
${me} input:disabled::-webkit-slider-thumb{cursor:default}
${me}-knot{translate:var(--x) var(--y)}
${me}-bead{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:3.5;transition:scale var(--sp-pop)}
${me} input:focus-visible{outline-offset:-2px}
${me}-clamp{fill:var(--sp-ink);scale:2;opacity:0;transition:scale var(--sp-pop),opacity 120ms,rotate var(--sp-pop);rotate:-60deg}
[data-pinned] ${me}-clamp{scale:1;opacity:1;rotate:0deg}
${me}-foot{display:grid;grid-template-columns:repeat(var(--n),1fr);justify-items:center;font-size:13px;font-variant-numeric:tabular-nums}
${me}-foot button{display:grid;justify-items:center;gap:4px;min-width:44px;min-height:52px;padding-block:4px;border-radius:8px;color:var(--sp-quiet);transition:scale var(--sp-press)}
${me}-foot button:active{scale:.92}
${me}-pin{display:block;overflow:visible;stroke:var(--sp-edge);stroke-width:2;translate:0 -3px;rotate:24deg;transition:translate var(--sp-pop),rotate var(--sp-pop),stroke 160ms}
${me}-head{fill:var(--sp-card);transition:fill 160ms}
${me}-foot [aria-pressed=true]{color:var(--sp-ink);font-weight:700}
${me}-foot [aria-pressed=true] ${me}-pin{stroke:var(--sp-ink);translate:0 2px;rotate:0deg}
${me}-foot [aria-pressed=true] ${me}-head{fill:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){${me}-bead,${me}-clamp,${me}-pin,${me}-foot button{transition:none}}
@media (forced-colors:active){${me}-rope{stroke:CanvasText}${me}-lay{display:none}${me}-bead{stroke:CanvasText;fill:Canvas}}
`;

export interface RopedBandsProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /** What the bands belong to. */
  label: string;
  /** One entry per band, left to right, with its level from 0 to 100. */
  bands: readonly { name: string; value: number }[];
  /** Called with all levels after any of them moved. */
  onValueChange?: (values: number[]) => void;
  /** Names of the bands that are pinned at the start. */
  defaultPinned?: readonly string[];
  /** The word for holding a band, read before its name. */
  pinLabel?: string;
}

/**
 * Level sliders that hang on one rope. Pulling one drags its neighbours along
 * by less and less, until the rope meets a pinned band.
 */
export function RopedBands({ label, bands, onValueChange, pinLabel = 'Pin', defaultPinned = [], className, ...props }: RopedBandsProps) {
  const [values, setValues] = useState(() => bands.map(({ value }) => value));
  const [pins, setPins] = useState(() => bands.map(({ name }) => defaultPinned.includes(name)));
  const root = useRef<HTMLDivElement>(null);
  /** The band in hand and where all levels were when it was taken. */
  const grip = useRef<{ index: number; base: number[] } | null>(null);
  const [springs] = useState<Spring[]>(() => values.map((value) => createSpring(value, { bounce: 0.38, duration: 260 }, 0.05)));

  const wake = useFrame(root, (frame) => {
    const knots = root.current?.querySelectorAll<SVGGElement>(`${me}-knot`);
    const inputs = Array.from(root.current?.querySelectorAll('input') ?? []);
    const goals = inputs.map((input) => Number(input.value));
    const held = grip.current?.index ?? 0;
    // A band further from the hand waits for the one before it, so the pull travels along the rope.
    const lag = goals.map((goal, index) => goal - springs[index]!.value);
    springs.forEach((spring, index) => {
      const before = index + Math.sign(held - index);
      const free = before !== index && !inputs[index]!.disabled;
      spring.target = goals[index]! - (free ? (lag[before] ?? 0) * 0.75 : 0);
      spring.step(frame);
      knots?.[index]?.style.setProperty('--y', `${rise(spring.value).toFixed(1)}px`);
    });
    const d = rope(springs.map((spring) => spring.value), inputs.map((input) => input.disabled));
    root.current?.querySelectorAll(`${me}-rope`).forEach((path) => path.setAttribute('d', d));
    return springs.some((spring) => !spring.resting);
  });

  const pull = (index: number, to: number): void => {
    if (grip.current?.index !== index) grip.current = { index, base: values };
    const { base } = grip.current;
    const delta = to - base[index]!;
    const next = [...base];
    next[index] = to;
    for (const way of [-1, 1]) {
      for (let at = index + way, share = SHARE; at >= 0 && at < base.length && !pins[at]; at += way, share *= SHARE) {
        next[at] = Math.round(clamp(base[at]! + delta * share));
      }
    }
    setValues(next);
    onValueChange?.(next);
    wake();
  };

  const release = (): void => {
    grip.current = null;
  };

  const [start] = useState(() => rope(values, pins));
  const id = useId();

  return (
    <>
      <Style name="roped-bands">{css}</Style>
      <div role="group" aria-label={label} {...props} ref={root} className={classes('sp sp-roped-bands', className)}>
        <div className="sp-roped-bands-title">{label}</div>
        <div className="sp-roped-bands-stage">
          {bands.map(({ name }, index) => (
            <input
              key={name}
              type="range"
              min={0}
              max={100}
              value={values[index]}
              disabled={pins[index]}
              aria-label={name}
              aria-orientation="vertical"
              style={{ left: column(index, bands.length) }}
              onChange={(event) => pull(index, Number(event.target.value))}
              onPointerUp={release}
              onBlur={release}
            />
          ))}
          <svg viewBox={`0 0 ${WIDE} ${HIGH}`} width={WIDE} height={HIGH} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {bands.map(({ name }, index) => (
              <path key={name} d={`M${column(index, bands.length)} ${rise(100)}V${rise(0)}`} stroke="var(--sp-line)" strokeWidth="4" />
            ))}
            <pattern id={`${id}lay`} patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(38)">
              <rect width="2.5" height="7" fill="#fff" opacity=".5" />
            </pattern>
            <path className="sp-roped-bands-rope" d={start} stroke="var(--sp-ink)" strokeWidth="13" />
            <path className="sp-roped-bands-rope" d={start} stroke="var(--sp-tone)" strokeWidth="9" />
            <path className="sp-roped-bands-rope sp-roped-bands-lay" d={start} stroke={`url(#${id}lay)`} strokeWidth="9" />
            {[2, WIDE - 2].map((x) => (
              <circle key={x} cx={x} cy={rise(50)} r="7" fill="var(--sp-paper)" stroke="var(--sp-ink)" strokeWidth="4" />
            ))}
            {bands.map(({ name, value }, index) => (
              <g key={name} className="sp-roped-bands-knot" data-pinned={pins[index] || undefined} data-grab={index === 2 ? '0,-64' : undefined} style={vars({ '--x': `${column(index, bands.length)}px`, '--y': `${rise(value)}px` })}>
                <circle className="sp-roped-bands-bead" r="11" />
                <path className="sp-roped-bands-clamp" d="M-15-9h30v5h-7v8h7v5h-30v-5h7v-8h-7z" />
              </g>
            ))}
          </svg>
        </div>
        <div className="sp-roped-bands-foot" style={vars({ '--n': bands.length })}>
          {bands.map(({ name }, index) => (
            <button
              key={name}
              type="button"
              aria-label={`${pinLabel} ${name}`}
              aria-pressed={pins[index]}
              onClick={() => {
                release();
                setPins(pins.map((pinned, at) => (at === index ? !pinned : pinned)));
                wake();
              }}
            >
              <svg className="sp-roped-bands-pin" viewBox="0 0 24 30" width="24" height="30" fill="none" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d="M12 17v11" />
                <path className="sp-roped-bands-head" d="M7 3h10l-2 7 4 4v3H5v-3l4-4z" />
              </svg>
              {name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}
