'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-gathered-range';
// Where the curtain hangs, in pixels of the drawing: its ends, the rail, the hem and the cord.
const [START, END, TOP, HEM, CORD] = [4, 284, 22, 138, 46];
// Both sides hold the same amount of cloth, however little room it has.
const FOLDS = 6;
// No two folds of a gathered cloth fall the same.
const DEPTH = [1, 0.7, 0.95, 0.65, 1.1, 0.8] as const;
/** Where a thumb stands for a share of the range. The native thumb is 44 wide, so this matches it. */
const at = (share: number): number => 30 + share * 228;

/**
 * The curtain for a span from `low` to `high`: its outline, the shaded backs of
 * the folds, their lit fronts, the wrinkles at the rail and the cord. `sway` is
 * how far each hem trails behind its moving cord lock.
 */
function cloth(low: number, high: number, sway: readonly [number, number] = [0, 0]): string[] {
  let hem = '';
  let back = '';
  let front = '';
  let pinch = '';
  let cord = `M${low.toFixed(1)} ${CORD}H${high.toFixed(1)}`;
  const sides = [
    [START, low, sway[0]],
    [low, high, 0],
    [high, END, sway[1]],
  ] as const;
  sides.forEach(([from, to, trail], side) => {
    if (side === 1) {
      hem += `L${to.toFixed(1)} ${HEM}`;
      return;
    }
    const pitch = (to - from) / FOLDS;
    // The tighter the cloth is pushed together, the deeper it has to fold.
    const tight = 1 - Math.min(1, pitch / 34);
    DEPTH.forEach((depth, fold) => {
      const x = from + fold * pitch;
      const drop = 2 + tight * 11 * depth;
      const n = (value: number): string => value.toFixed(1);
      // The hem swings down round the front of a fold and up into the crease behind it.
      hem += `C${n(x + pitch * 0.2 + trail)} ${n(HEM + drop)} ${n(x + pitch * 0.8 + trail)} ${n(HEM + drop)} ${n(x + pitch + (fold < FOLDS - 1 ? trail * 0.6 : 0))} ${fold < FOLDS - 1 ? n(HEM - drop * 0.5) : HEM}`;
      const crease = fold ? x + trail * 0.6 : x;
      const wide = pitch * (0.2 + tight * 0.14);
      // The outer edge of the cloth has no crease beyond it.
      if (fold || side) back += `M${n(x)} ${TOP}C${n(x)} ${TOP + 40} ${n(crease - wide)} ${HEM - 40} ${n(crease - wide)} ${n(HEM + drop * 0.1)}L${n(crease + wide)} ${n(HEM + drop * 0.1)}C${n(crease + wide)} ${HEM - 40} ${n(x)} ${TOP + 40} ${n(x)} ${TOP}Z`;
      const mid = x + pitch / 2;
      front += `M${n(mid)} ${TOP + 16}C${n(mid)} ${TOP + 50} ${n(mid + trail - pitch * 0.14)} ${HEM - 30} ${n(mid + trail - pitch * 0.14)} ${n(HEM + drop * 0.6)}L${n(mid + trail + pitch * 0.14)} ${n(HEM + drop * 0.6)}C${n(mid + trail + pitch * 0.14)} ${HEM - 30} ${n(mid)} ${TOP + 50} ${n(mid)} ${TOP + 16}Z`;
      // The cord shows on the front of each fold and dives under the next.
      cord += `M${n(mid - pitch * 0.3)} ${CORD}h${n(pitch * 0.6)}`;
      if (fold) pinch += `M${n(x)} ${TOP + 3}v7M${n(x)} ${CORD + 8}v${n(4 + tight * 8 * depth)}`;
    });
  });
  return [`M${START} ${TOP}V${HEM}${hem}V${TOP}Z`, back, front, pinch, cord];
}

// lint-ok: physical - the drawing is mirrored as a whole for right to left
const css = `
${me}{display:grid;gap:6px;width:288px}
${me}-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-weight:600}
${me}-head output{font-size:20px;font-variant-numeric:tabular-nums}
${me}-stage{position:relative;height:160px;border-radius:12px}
${me}-stage:has(input:focus-visible){outline:2px solid var(--sp-ring);outline-offset:2px}
${me}-stage>svg{overflow:visible;direction:ltr;pointer-events:none}
[dir=rtl] ${me}-stage>svg{scale:-1 1}
${me} input{position:absolute;inset-inline:8px;top:${CORD - 28}px;width:272px;height:56px;appearance:none;pointer-events:none;outline:none}
${me} input::-webkit-slider-thumb{appearance:none;width:44px;height:56px;pointer-events:auto;cursor:grab;touch-action:none}
${me} input::-moz-range-thumb{width:44px;height:56px;border:0;background:none;pointer-events:auto;cursor:grab}
${me} input:active::-webkit-slider-thumb{cursor:grabbing}
${me} input::-moz-range-track{background:none}
${me}-lock{translate:var(--x) ${CORD}px}
${me}-barrel{fill:var(--sp-ink);stroke:var(--sp-paper);stroke-width:2.5;transition:scale var(--sp-press)}
${me}-ring{fill:none;stroke:var(--sp-ring);stroke-width:3;opacity:0}
${me}-stage:has(input:nth-of-type(1):focus-visible) [data-end=low] ${me}-ring,${me}-stage:has(input:nth-of-type(2):focus-visible) [data-end=high] ${me}-ring{opacity:1}
${me}-stage:has(input:nth-of-type(1):active) [data-end=low] ${me}-barrel,${me}-stage:has(input:nth-of-type(2):active) [data-end=high] ${me}-barrel{scale:1.12}
@media (prefers-reduced-motion:reduce){${me}-barrel{transition:none}}
@media (forced-colors:active){${me}-body{fill:Canvas;stroke:CanvasText}${me}-light,${me}-stitch,${me}-cord{stroke:CanvasText}${me}-back,${me}-front{fill:none;stroke:CanvasText}${me}-barrel{fill:CanvasText}${me}-ring{stroke:Highlight}}
`;

export interface GatheredRangeProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What the range is of. Stands above the cloth. */
  label: string;
  /** Lowest possible number. */
  min?: number;
  /** Highest possible number. */
  max?: number;
  /** The chosen span at the start. */
  defaultValue?: readonly [number, number];
  /** Writes a number for people. */
  format?: (value: number) => string;
  /** Called with the new span. */
  onValueChange?: (value: [number, number]) => void;
}

/**
 * A range as a curtain on a drawstring with two cord locks. What lies outside
 * the chosen span is pushed into deep folds, and the span itself hangs flat.
 */
export function GatheredRange({ label, min = 0, max = 100, defaultValue = [25, 75], format = String, onValueChange, className, ...props }: GatheredRangeProps) {
  const [value, setValue] = useState<[number, number]>([defaultValue[0], defaultValue[1]]);
  const share = (number: number): number => (number - min) / (max - min || 1);
  const [low, high] = [at(share(value[0])), at(share(value[1]))];
  const root = useRef<HTMLDivElement>(null);
  const art = useRef<SVGSVGElement>(null);
  const [springs] = useState(() => [createSpring(low, { bounce: 0.28, duration: 380 }, 0.05), createSpring(high, { bounce: 0.28, duration: 380 }, 0.05)] as const);
  const [start] = useState(() => cloth(low, high));

  const wake = useFrame(root, (frame) => {
    const locks = art.current?.querySelectorAll<SVGGElement>(`${me}-lock`);
    const inputs = root.current?.querySelectorAll('input');
    if (!locks || !inputs) return;
    const xs = springs.map((spring, index) => {
      spring.target = at(share(Number(inputs[index]?.value)));
      const x = spring.step(frame);
      // The tail of the cord is loose, so it trails behind and swings back.
      locks[index]?.querySelector<SVGGElement>(`${me}-tail`)?.setAttribute('transform', `rotate(${Math.max(-48, Math.min(48, spring.speed * 0.22)).toFixed(1)})`);
      return x;
    });
    // The hem is heavy and free, so it swings after the lock that pushes it.
    const sway = springs.map((spring) => Math.max(-11, Math.min(11, spring.speed * -0.045)));
    const d = cloth(xs[0] ?? 0, xs[1] ?? 0, [sway[0] ?? 0, sway[1] ?? 0]);
    art.current?.querySelectorAll('[data-part]').forEach((path) => path.setAttribute('d', d[Number(path.getAttribute('data-part'))] ?? ''));
    art.current?.querySelectorAll(`${me}-stitch`).forEach((line) => {
      line.setAttribute('x1', ((xs[0] ?? 0) + 6).toFixed(1));
      line.setAttribute('x2', Math.max((xs[0] ?? 0) + 6, (xs[1] ?? 0) - 6).toFixed(1));
    });
    return springs.some((spring) => !spring.resting);
  });

  const change = (end: 0 | 1, raw: number): void => {
    const next: [number, number] = [...value];
    next[end] = end ? Math.max(raw, value[0]) : Math.min(raw, value[1]);
    setValue(next);
    onValueChange?.(next);
    wake();
  };

  return (
    <>
      <Style name="gathered-range">{css}</Style>
      <div role="group" aria-label={label} {...props} ref={root} className={classes('sp sp-gathered-range', className)}>
        <div className="sp-gathered-range-head">
          <span>{label}</span>
          <output dir="auto">{`${format(value[0])} – ${format(value[1])}`}</output>
        </div>
        <div className="sp-gathered-range-stage">
          <svg ref={art} viewBox="0 0 288 160" width="288" height="160" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={`M2 ${TOP - 3}H286`} stroke="var(--sp-ink)" strokeWidth="5" />
            <path className="sp-gathered-range-body" data-part="0" d={start[0]} fill="var(--sp-tone)" />
            <path className="sp-gathered-range-back" data-part="1" d={start[1]} fill="#000" opacity=".3" />
            <path className="sp-gathered-range-front" data-part="2" d={start[2]} fill="#fff" opacity=".17" />
            <path className="sp-gathered-range-light" data-part="3" d={start[3]} stroke="#000" strokeWidth="1.5" opacity=".35" />
            <path className="sp-gathered-range-cord" data-part="4" d={start[4]} stroke="var(--sp-on-tone)" strokeWidth="2.5" />
            {/* The stitching of the casing shows only where the cloth lies flat. */}
            <line className="sp-gathered-range-stitch" x1={low + 6} x2={Math.max(low + 6, high - 6)} y1={CORD + 14} y2={CORD + 14} stroke="var(--sp-on-tone)" strokeWidth="1.5" strokeDasharray="5 4" opacity=".75" />
            <line className="sp-gathered-range-stitch" x1={low + 6} x2={Math.max(low + 6, high - 6)} y1={HEM - 9} y2={HEM - 9} stroke="var(--sp-on-tone)" strokeWidth="1.5" strokeDasharray="5 4" opacity=".75" />
            {([low, high] as const).map((x, index) => (
              <g key={index} className="sp-gathered-range-lock" data-end={index ? 'high' : 'low'} data-grab={index ? undefined : true} style={vars({ '--x': `${x}px` })}>
                <g className="sp-gathered-range-tail">
                  <path d="M0 12Q-2 40 0 62" stroke="var(--sp-ink)" strokeWidth="3" />
                  <path d="M-4 60h8l1.500 12h-11z" fill="var(--sp-ink)" />
                </g>
                <rect className="sp-gathered-range-ring" x="-17" y="-25" width="34" height="50" rx="17" />
                <g className="sp-gathered-range-barrel">
                  <rect x="-12" y="-20" width="24" height="40" rx="10" />
                  <circle r="5" fill="var(--sp-paper)" stroke="none" />
                </g>
              </g>
            ))}
          </svg>
          {([0, 1] as const).map((end) => (
            <input
              key={end}
              type="range"
              min={min}
              max={max}
              value={value[end]}
              aria-label={`${label}, ${end ? 'highest' : 'lowest'}`}
              aria-valuetext={format(value[end])}
              // When both locks meet at the far end, the low one has to be on top to get away.
              style={end === 0 && share(value[0]) > 0.9 ? { zIndex: 1 } : undefined}
              onChange={(event) => change(end, Number(event.target.value))}
            />
          ))}
        </div>
      </div>
    </>
  );
}
