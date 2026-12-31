'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-buffer-bump{display:block;container-type:inline-size;line-height:1.2;text-align:start}
.sp-buffer-bump-text{display:block;font-size:min(1em,calc(100cqi / (var(--n)*.5)))}
.sp-buffer-bump-line{display:block;white-space:nowrap}
.sp-buffer-bump-word{display:inline-block;color:var(--sp-tone-ink);transform-origin:0 85%}
.sp-buffer-bump-word:dir(rtl){transform-origin:100% 85%}
.sp-buffer-bump-after{display:inline-block;white-space:pre}
`;

const SPRING_MS = 900;
const STEPS = 45;
/** A soft buffer let go: past its length, back, and still. */
const released = (t: number): number => (t >= 1 ? 1 : 1 - Math.exp(-5.2 * t) * Math.cos(13 * t));
const LOAD = 0.76;

export interface BufferBumpProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The line above the changing word. */
  before: string;
  /** The words that take turns. Very different lengths show it best. */
  words: readonly string[];
  /** What follows the changing word on its line, and gets pushed about. */
  after: string;
  /** Time each word stays, in milliseconds. */
  stay?: number;
}

/**
 * The changing word is a rubber buffer. It is pressed together, comes back as
 * the next word and springs out to its full length, and the words behind it
 * ride on its end.
 */
export function BufferBump({ before, words, after, stay = 1800, className, ...props }: BufferBumpProps) {
  const longest = Math.max(before.length, ...words.map((text) => text.length + after.length + 1));
  const root = useRef<HTMLSpanElement>(null);
  const word = useRef<HTMLSpanElement>(null);
  const tail = useRef<HTMLSpanElement>(null);
  const [index, setIndex] = useState(0);
  const clock = useRef(0);
  const loading = useRef(false);
  /** How long the pressed word was, so the next one starts at that length. */
  const pressed = useRef(0);

  /** Moves both together: the word takes `from` to `to` of its length, the rest stays on its end. */
  const squeeze = (scale: (t: number) => number, duration: number): Animation | undefined => {
    const element = word.current;
    if (!element || !tail.current) return undefined;
    const width = element.offsetWidth;
    const side = getComputedStyle(element).direction === 'rtl' ? -1 : 1;
    const at = Array.from({ length: STEPS + 1 }, (_, step) => scale(step / STEPS));
    const timing: KeyframeAnimationOptions = { duration, fill: 'forwards' };
    tail.current.animate(
      at.map((x) => ({ translate: `${(side * width * (x - 1)).toFixed(2)}px 0` })),
      timing,
    );
    return element.animate(
      at.map((x) => ({ scale: `${x.toFixed(4)} ${Math.min(1.16, Math.max(0.9, 1 + (1 - x) * 0.34)).toFixed(4)}` })),
      timing,
    );
  };

  useFrame(root, ({ delta, still }) => {
    if (still || loading.current || words.length < 2) return;
    clock.current += delta;
    if (clock.current < stay / 1000) return;
    loading.current = true;
    const load = squeeze((t) => 1 - (1 - LOAD) * t * t, 230);
    void load?.finished.then(() => {
      pressed.current = (word.current?.offsetWidth ?? 0) * LOAD;
      setIndex((old) => (old + 1) % words.length);
    });
  });

  useLayoutEffect(() => {
    const element = word.current;
    if (!element || !pressed.current) return;
    for (const animation of [...element.getAnimations(), ...(tail.current?.getAnimations() ?? [])]) animation.cancel();
    const from = pressed.current / element.offsetWidth;
    squeeze((t) => from + (1 - from) * released(t), SPRING_MS);
    element.animate({ opacity: [0.2, 1] }, 120);
    pressed.current = 0;
    clock.current = 0;
    loading.current = false;
  }, [index]);

  return (
    <>
      <Style name="buffer-bump">{css}</Style>
      <span dir="auto" {...props} ref={root} className={classes('sp sp-buffer-bump', className)}>
        <span className="sp-sr">{`${before} ${words.join(', ')} ${after}`}</span>
        <span className="sp-buffer-bump-text" aria-hidden="true" style={vars({ '--n': longest })}>
          <span className="sp-buffer-bump-line">{before}</span>
          <span className="sp-buffer-bump-line">
            <span ref={word} className="sp-buffer-bump-word">
              {words[index % words.length]}
            </span>
            <span ref={tail} className="sp-buffer-bump-after">{` ${after}`}</span>
          </span>
        </span>
      </span>
    </>
  );
}
