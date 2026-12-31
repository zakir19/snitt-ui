'use client';

import { Fragment, useId, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-knot-strength';
/** Width of the drawing, and the height the rope is strung at. */
const [WIDE, LINE] = [288, 68];
/** The strongest level, and the number of steps from slack to tight. */
const TOP = 4;
// For each level from 0 to 4: the size of the knot, and how much the rope sags.
const SIZE = [15, 20, 17, 14, 11] as const;
const SAG = [18, 9, 5, 2, 0] as const;

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));
const blend = (table: readonly number[], at: number): number => {
  const low = clamp(Math.floor(at), 0, TOP - 1);
  return table[low]! + (table[low + 1]! - table[low]!) * (at - low);
};

/**
 * One point of the tied part, `t` from -2 to 2. `loop` goes from a straight
 * rope to a single crossed loop, `knot` from that loop to an overhand knot. The
 * knot is Shastri's polynomial trefoil, so its crossings are the real ones.
 */
function point(t: number, loop: number, knot: number): [number, number] {
  const u = t / 2;
  const bightX = 2 * u + loop * (0.6 * u - 1.3 * Math.sin(Math.PI * u));
  const bightY = -1.5 * loop * (1 + Math.cos(Math.PI * u));
  const [knotX, knotY] = [t ** 3 - 3 * t, t ** 4 - 4 * t ** 2];
  return [bightX + (knotX - bightX) * knot, bightY + (knotY - bightY) * knot];
}

/** The whole rope, and after it the three short stretches that lie on top at a crossing. */
function rope(level: number, slide: number): string[] {
  const at = clamp(level, 0, TOP + 0.25);
  const [size, sag, loop, knot] = [blend(SIZE, at), blend(SAG, at), clamp(at, 0, 1), clamp(at - 1, 0, 1)];
  const [centre, base] = [WIDE / 2 + slide, LINE + sag * 0.5];
  const place = (t: number): [number, number] => {
    const [x, y] = point(t, loop, knot);
    return [centre + x * size, base + y * size];
  };
  const text = ([x, y]: [number, number]): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
  const line = (from: number, to: number, steps: number): string =>
    Array.from({ length: steps + 1 }, (_, step) => text(place(from + ((to - from) * step) / steps))).join('L');
  const [start, end] = [place(-2), place(2)];
  // The rope leaves and enters the knot along its own direction, so there is no kink.
  const lean = (from: [number, number], t: number): [number, number] => {
    const next = place(t);
    const way = Math.hypot(next[0] - from[0], next[1] - from[1]) || 1;
    return [from[0] - ((next[0] - from[0]) / way) * 30, from[1] - ((next[1] - from[1]) / way) * 30];
  };
  const [hang, droop] = [LINE, sag * 1.2];
  const whole = `M10 ${hang}C36 ${(hang + droop).toFixed(1)} ${text(lean(start, -1.98))} ${text(start)}L${line(-2, 2, 96)}C${text(lean(end, 1.98))} ${WIDE - 36} ${(hang + droop).toFixed(1)} ${WIDE - 10} ${hang}`;
  // Where the rope passes over itself: one place while it is a loop, three once it is a knot.
  const over = knot > 0.5 ? [-1.732, 0.518, 1.932] : loop > 0.6 ? [1] : [];
  const tops = over.map((t) => {
    const [from, to] = [place(t - 0.02), place(t + 0.02)];
    const half = clamp((0.02 * 11) / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1), 0.04, 0.3);
    return `M${line(t - half, t + half, 8)}`;
  });
  return [whole, tops[0] ?? '', tops[1] ?? '', tops[2] ?? ''];
}

/** A rough guess from length and variety. Pass your own `strength` for anything that guards money. */
function guess(password: string): number {
  if (!password) return 0;
  const kinds = [/\p{Ll}/u, /\p{Lu}/u, /\p{Nd}/u, /[^\p{L}\p{Nd}]/u].filter((kind) => kind.test(password)).length;
  return Math.min(TOP, 1 + Number(password.length >= 6) + Number(password.length >= 10) + Number(kinds >= 3));
}

// lint-ok: physical - a rope is tied the same way in every language
const css = `
${me}{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;width:${WIDE}px}
${me}>label{font-weight:600}
${me}-box{display:flex;border:1.5px solid var(--sp-edge);border-radius:10px;background:var(--sp-card)}
${me}-box:has(input:focus-visible){outline:2px solid var(--sp-ring);outline-offset:2px}
${me}-box input{flex:1;min-width:0;min-height:44px;padding-inline:12px;outline:none}
${me}-box input:focus-visible{outline:none}
${me}-box button{min-width:60px;min-height:44px;padding-inline:10px;font-size:14px;font-weight:600;border-radius:8px}
${me} svg{overflow:visible;direction:ltr}
${me}-line{stroke:var(--sp-ink);transition:stroke 250ms}
${me}[data-level="4"] ${me}-line{stroke:var(--sp-tone)}
${me}-halo{stroke:var(--sp-paper)}
${me}-status{display:flex;justify-content:space-between;gap:10px;font-size:14px;color:var(--sp-quiet)}
${me}-status b{color:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){${me}-line{transition:none}}
@media (forced-colors:active){${me}-line,${me}[data-level="4"] ${me}-line{stroke:CanvasText}${me}-halo{stroke:Canvas}}
`;

export interface KnotStrengthProps extends Omit<ComponentProps<'input'>, 'type' | 'children' | 'value'> {
  /** Name of the field. */
  label: string;
  /** Your own measure, from 0 for empty to 4 for strong. */
  strength?: (password: string) => number;
  /** A word for each level, from empty to strong. */
  words?: readonly [string, string, string, string, string];
  /** What to do about it, for each level. */
  hints?: readonly [string, string, string, string, string];
  /** Words on the button that shows the password. */
  toggle?: { show: string; hide: string };
}

/**
 * A password field with a rope under it. With each step of strength the rope
 * goes from slack to a loop, to a loose knot, to a tight one. A weak one slips
 * when the rope is tugged as you leave the field.
 */
export function KnotStrength({ label, strength = guess, words = ['Not tied', 'Weak', 'Fair', 'Good', 'Strong'], hints = ['Type a password', 'Add more characters', 'Make it longer', 'Mix in a symbol', 'This will hold'], toggle = { show: 'Show', hide: 'Hide' }, className, onChange, onBlur, onFocus, ...props }: KnotStrengthProps) {
  const [level, setLevel] = useState(0);
  const [shown, setShown] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const [springs] = useState(() => ({
    level: createSpring(0, { bounce: 0.3, duration: 480 }, 0.002),
    slide: createSpring(0, { bounce: 0.55, duration: 620 }, 0.05),
  }));
  const [start] = useState(() => rope(0, 0));
  const id = useId();

  const wake = useFrame(root, (frame) => {
    // A knot that has slipped stays where it slid to, a little undone, until you come back to it.
    const slipped = root.current?.dataset.slip !== undefined;
    springs.level.target = Number(root.current?.dataset.level) - (slipped ? 0.45 : 0);
    springs.slide.target = slipped ? 30 : 0;
    const d = rope(springs.level.step(frame), springs.slide.step(frame));
    root.current?.querySelectorAll('[data-part]').forEach((path) => path.setAttribute('d', d[Number(path.getAttribute('data-part'))] ?? ''));
    return !springs.level.resting || !springs.slide.resting;
  });

  const tug = (): void => {
    if (!level) return;
    // A weak knot gives: it slides along the rope and opens. A strong one only draws tighter.
    if (level < 3) {
      if (root.current) root.current.dataset.slip = '';
      springs.slide.speed += 420;
    } else springs.level.speed += level === 4 ? 2.5 : -1;
    wake();
  };

  const settle = (): void => {
    delete root.current?.dataset.slip;
    wake();
  };

  return (
    <>
      <Style name="knot-strength">{css}</Style>
      <div ref={root} data-level={level} className={classes('sp sp-knot-strength', className)}>
        <label htmlFor={id}>{label}</label>
        <span className="sp-knot-strength-box">
          <input
            autoComplete="new-password"
            spellCheck={false}
            {...props}
            id={id}
            type={shown ? 'text' : 'password'}
            aria-describedby={`${id}status`}
            onChange={(event) => {
              const next = Math.max(0, Math.min(TOP, Math.round(strength(event.target.value))));
              setLevel(next);
              if (root.current) root.current.dataset.level = String(next);
              settle();
              onChange?.(event);
            }}
            onFocus={(event) => {
              settle();
              onFocus?.(event);
            }}
            onBlur={(event) => {
              tug();
              onBlur?.(event);
            }}
          />
          <button type="button" aria-pressed={shown} onClick={() => setShown(!shown)}>
            {shown ? toggle.hide : toggle.show}
          </button>
        </span>
        <svg viewBox={`0 0 ${WIDE} 88`} width={WIDE} height="88" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          {/* The stretch on top cuts a narrow gap into what runs under it, which shows what is over what. */}
          {start.map((d, part) => (
            <Fragment key={part}>
              <path data-part={part} className="sp-knot-strength-halo" d={d} strokeWidth="12" strokeLinecap="butt" />
              <path data-part={part} className="sp-knot-strength-line" d={d} strokeWidth="6.500" />
            </Fragment>
          ))}
          <path d={`M8 ${LINE - 8}v16M${WIDE - 8} ${LINE - 8}v16`} stroke="var(--sp-ink)" strokeWidth="9" />
        </svg>
        <div id={`${id}status`} className="sp-knot-strength-status" role="status">
          <b>{words[level]}</b>
          <span>{hints[level]}</span>
        </div>
      </div>
    </>
  );
}
