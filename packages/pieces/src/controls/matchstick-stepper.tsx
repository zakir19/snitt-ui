'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

// Where a stick lies in each of the seven segments: a to g, as x, y and turn.
// The turns keep two match heads from crowding one corner.
const PLACES = [
  [25, 5, 90],
  [46, 26, 180],
  [46, 66, 180],
  [25, 87, -90],
  [4, 66, 0],
  [4, 26, 0],
  [25, 46, -90],
] as const;
const DIGITS = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'].map((lit) => [...lit].map((letter) => letter.charCodeAt(0) - 97));
/** Places 7 to 13 are the spares, lying side by side under the digit. */
const SPARE = 7;
const where = (place: number): readonly [number, number, number] => PLACES[place] ?? [7 + (place - SPARE) * 6, 125, 0];

/** Puts the sticks of one digit where the next number needs them, moving as few and as little as it can. */
function lay(sticks: readonly number[], lit: readonly number[]): number[] {
  const next = [...sticks];
  const wanted = lit.filter((place) => !sticks.includes(place));
  const loose = next.map((place, stick) => ({ place, stick })).filter(({ place }) => !lit.includes(place));
  const far = (from: number, to: number): number => Math.hypot(where(from)[0] - where(to)[0], where(from)[1] - where(to)[1]);
  for (const goal of wanted) {
    // Take a stick that has to leave anyway before reaching for a spare.
    loose.sort((a, b) => Number(a.place >= SPARE) - Number(b.place >= SPARE) || far(a.place, goal) - far(b.place, goal));
    const pick = loose.shift();
    if (pick) next[pick.stick] = goal;
  }
  const free = Array.from({ length: 7 }, (_, index) => SPARE + index).filter((place) => !next.includes(place));
  for (const { place, stick } of loose) if (place < SPARE) next[stick] = free.shift() ?? place;
  return next;
}

const unused = (): number[] => Array.from({ length: 7 }, (_, index) => SPARE + index);
const spread = (value: number, places: number): number[][] =>
  Array.from({ length: places }, (_, index) => {
    const power = 10 ** (places - 1 - index);
    // A leading zero is not written: its sticks stay in the tray.
    const lit = value < power && power > 1 ? [] : (DIGITS[Math.floor(value / power) % 10] ?? []);
    return lay(unused(), lit);
  });

// lint-ok: physical - a digit is a drawing, the same in both directions
const css = `
.sp-matchstick-stepper{display:inline-flex;align-items:flex-start;gap:14px}
.sp-matchstick-stepper button{display:grid;place-items:center;width:48px;height:48px;margin-block-start:22px;border:1.5px solid var(--sp-edge);border-radius:50%;background:var(--sp-card);font-size:24px;line-height:1;transition:scale var(--sp-press)}
.sp-matchstick-stepper button:active:not([aria-disabled=true]){scale:.9}
.sp-matchstick-stepper button[aria-disabled=true]{border-color:var(--sp-line);color:var(--sp-quiet);cursor:default}
.sp-matchstick-stepper-digits{display:flex;gap:14px;direction:ltr}
.sp-matchstick-stepper-digit{position:relative;width:50px;height:146px}
.sp-matchstick-stepper-digit::after{content:'';position:absolute;inset-inline:0;top:104px;height:42px;border-radius:7px;background:var(--sp-soft)}
.sp-matchstick-stepper-stick{position:absolute;z-index:1;left:-2.500px;top:-17px;width:5px;height:34px;border-radius:1.500px;background:light-dark(oklch(.6 .095 68),oklch(.77 .08 78));translate:var(--x) var(--y);rotate:var(--turn);transition:translate var(--sp-move) var(--wait),rotate var(--sp-move) var(--wait),scale var(--sp-move) var(--wait),opacity 200ms var(--wait)}
.sp-matchstick-stepper-stick::before{content:'';position:absolute;left:-1.500px;top:-2px;width:8px;height:11px;border-radius:50% 50% 45% 45%;background:var(--sp-bad)}
.sp-matchstick-stepper-stick[data-spare]{scale:.9;opacity:.62}
@media (prefers-reduced-motion:reduce){.sp-matchstick-stepper-stick,.sp-matchstick-stepper button{transition:none}}
@media (forced-colors:active){.sp-matchstick-stepper-stick,.sp-matchstick-stepper-stick::before{background:CanvasText;forced-color-adjust:none}.sp-matchstick-stepper-stick[data-spare]{background:GrayText}}
`;

export interface MatchstickStepperProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** What is being counted. Names the whole control. */
  label: string;
  /** Where it starts. */
  defaultValue?: number;
  /** Lowest number. Not below 0. */
  min?: number;
  /** Highest number. */
  max?: number;
  /** Called with the new number. */
  onValueChange?: (value: number) => void;
}

/**
 * A stepper whose number is laid out in matchsticks. Stepping slides and turns
 * only the sticks the next digit needs, and the rest wait in the tray.
 */
export function MatchstickStepper({ label, defaultValue = 1, min = 0, max = 99, onValueChange, className, ...props }: MatchstickStepperProps) {
  const places = String(max).length;
  const [{ value, sticks }, setState] = useState(() => ({ value: defaultValue, sticks: spread(defaultValue, places) }));

  const step = (by: number): void => {
    const next = Math.min(max, Math.max(min, value + by));
    if (next === value) return;
    const wanted = spread(next, places).map((digit) => digit.filter((place) => place < SPARE));
    setState({ value: next, sticks: sticks.map((digit, index) => lay(digit, wanted[index] ?? [])) });
    onValueChange?.(next);
  };

  return (
    <>
      <Style name="matchstick-stepper">{css}</Style>
      <div role="group" aria-label={label} {...props} className={classes('sp sp-matchstick-stepper', className)}>
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} aria-disabled={value <= min} onClick={() => step(-1)}>
          −
        </button>
        <span className="sp-matchstick-stepper-digits" aria-hidden="true">
          {sticks.map((digit, at) => (
            <span key={at} className="sp-matchstick-stepper-digit">
              {digit.map((place, stick) => {
                const [x, y, turn] = where(place);
                return (
                  <span
                    key={stick}
                    className="sp-matchstick-stepper-stick"
                    data-spare={place >= SPARE || undefined}
                    style={vars({ '--x': `${x}px`, '--y': `${y}px`, '--turn': `${turn}deg`, '--wait': `${(at * 2 + stick) * 22}ms` })}
                  />
                );
              })}
            </span>
          ))}
        </span>
        <output className="sp-sr">{`${value} ${label.toLowerCase()}`}</output>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} aria-disabled={value >= max} onClick={() => step(1)}>
          +
        </button>
      </div>
    </>
  );
}
