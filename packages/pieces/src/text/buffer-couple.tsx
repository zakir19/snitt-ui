import type { ComponentProps } from 'react';
import { Split, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** Time between two words setting off, and how long one rolls, in ms. */
const APART = 240;
const ROLL = 420;
/** How far a struck word leans, in degrees, and how long the knock takes to reach the next one. */
const LEAN = 10;
const PASS = 60;

const css = `
.sp-buffer-couple{--dir:1;display:block;overflow:clip;text-align:center;line-height:1.25;padding-inline:.5em}
.sp-buffer-couple:dir(rtl){--dir:-1}
.sp-buffer-couple-wagon{margin-inline:.09em;transform-origin:0 80%;animation:sp-buffer-couple-roll var(--time) both,sp-buffer-couple-lurch var(--time) both,sp-buffer-couple-show 140ms calc(var(--i)*${APART}ms) both}
.sp-buffer-couple-wagon:dir(rtl){transform-origin:100% 80%}
@keyframes sp-buffer-couple-lurch{from{transform:skewX(0deg)}to{transform:skewX(calc(${LEAN}deg*var(--dir)))}}
@keyframes sp-buffer-couple-roll{from{translate:calc(var(--from)*var(--dir)) 0}to{translate:0 0}}
@keyframes sp-buffer-couple-show{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-buffer-couple-wagon{animation:none}}
`;

/** How far out a word starts, in px. */
const FROM = 90;
const STEP = 16;

const hits = (index: number): number => index * APART + ROLL;

/** A knock: shoved one way, back past the middle, at rest. */
function knock(since: number): number {
  if (since < 0 || since > 360) return 0;
  if (since < 130) return Math.sin((Math.PI * since) / 130);
  return -0.16 * Math.sin((Math.PI * (since - 130)) / 230);
}

/** How hard a word is struck at a moment, by every word that couples behind it. Less for each one in between. */
function struck(time: number, word: number, count: number): number {
  let force = 0;
  for (let other = word + 1; other < count; other += 1) {
    const far = other - word - 1;
    force += 0.72 ** far * knock(time - hits(other) - far * PASS);
  }
  return force;
}

/** A value over the whole arrival, as an easing curve. */
function curve(total: number, at: (time: number) => number): string {
  const samples = Math.ceil(total / STEP);
  return `linear(${Array.from({ length: samples + 1 }, (_, step) => at((step / samples) * total).toFixed(3)).join(',')})`;
}

/** Where one word is: rolling in at nearly full speed, bouncing off, then shoved on by those behind. */
function path(word: number, count: number, total: number): string {
  return curve(total, (time) => {
    const rolled = Math.min(1, Math.max(0, (time - word * APART) / ROLL));
    const bounce = word ? 6 * knock(time - hits(word)) : 0;
    return 1 - (FROM * (1 - rolled) ** 1.15 + bounce - 4 * struck(time, word, count)) / FROM;
  });
}

/** The body of a wagon rocks when it is hit, or hits. */
function lean(word: number, count: number, total: number): string {
  return curve(total, (time) => struck(time, word, count) - (word ? knock(time - hits(word)) : 0));
}

export interface BufferCoupleProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The sentence that gets put together. */
  children: string;
}

/** Words roll in one at a time and couple like wagons: each bump runs back down the line, a little weaker at every word. */
export function BufferCouple({ children, className, style, ...props }: BufferCoupleProps) {
  const count = children.trim().split(/\s+/).length;
  const total = hits(count - 1) + count * PASS + 360;
  return (
    <>
      <Style name="buffer-couple">{css}</Style>
      <span dir="auto" {...props} className={classes('sp sp-buffer-couple', className)} style={{ ...vars({ '--time': `${total}ms`, '--from': `${FROM}px` }), ...style }}>
        <Split
          by="word"
          render={({ text, index }) => (
            <span className="sp-word sp-buffer-couple-wagon" style={{ ...vars({ '--i': index }), animationTimingFunction: `${path(index, count, total)},${lean(index, count, total)}` }}>
              {text}
            </span>
          )}
        >
          {children}
        </Split>
      </span>
    </>
  );
}
