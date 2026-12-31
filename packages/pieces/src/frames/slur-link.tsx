'use client';

import { useEffect, useEffectEvent, useRef, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-slur-link{position:relative;margin:0;line-height:2.3}
.sp-slur-link-word{display:inline-block;line-height:1.2;white-space:nowrap;color:var(--sp-tone-ink);font-weight:700;animation:sp-slur-link-beat 420ms 250ms var(--sp-out)}
.sp-slur-link-word~.sp-slur-link-word{animation-delay:900ms}
/* Each word gives under the pen, one beat after the other, as two notes played in one breath. */
@keyframes sp-slur-link-beat{35%{translate:0 4px}}
.sp-slur-link svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;fill:var(--sp-tone-ink)}
.sp-slur-link-arc{animation:sp-slur-link-draw 700ms 250ms var(--sp-both) both}
.sp-slur-link-arc+.sp-slur-link-arc{animation-delay:600ms}
@keyframes sp-slur-link-draw{from{clip-path:inset(-60px 100% -60px -10px)}to{clip-path:inset(-60px -10px -60px -10px)}}
[dir=rtl] .sp-slur-link-arc{animation-name:sp-slur-link-draw-back}
@keyframes sp-slur-link-draw-back{from{clip-path:inset(-60px -10px -60px 100%)}to{clip-path:inset(-60px -10px -60px -10px)}}
@media (prefers-reduced-motion:reduce){.sp-slur-link-arc,.sp-slur-link-word{animation:none}}
`;

/** A filled arc from one point to another: thin at both ends, thick in the middle, like an engraved slur. */
function slur(x1: number, y1: number, x2: number, y2: number, rise: number): string {
  const reach = (x2 - x1) * 0.24;
  const curve = (lift: number): [string, string] => [`${(x1 + reach).toFixed(1)} ${(y1 - lift).toFixed(1)}`, `${(x2 - reach).toFixed(1)} ${(y2 - lift).toFixed(1)}`];
  const [a, b] = curve(rise + 6);
  const [c, d] = curve(rise - 0.5);
  return `M${x1.toFixed(1)} ${y1.toFixed(1)}C${a} ${b} ${x2.toFixed(1)} ${y2.toFixed(1)}C${d} ${c} ${x1.toFixed(1)} ${y1.toFixed(1)}Z`;
}

export interface SlurLinkProps extends Omit<ComponentProps<'p'>, 'children'> {
  /** The sentence. */
  children: string;
  /** The first of the two words to tie, as it is written in the sentence. */
  from: string;
  /** The second one, later in the sentence. */
  to: string;
}

/**
 * Two words tied with a slur, as notes are in music. It stretches to stay on
 * them when the text wraps another way, and breaks across a line the way an
 * engraver breaks it.
 */
export function SlurLink({ children, from, to, className, ...props }: SlurLinkProps) {
  const root = useRef<HTMLParagraphElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const second = useRef<HTMLSpanElement>(null);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  // x1 y1 x2 y2 and the rise, for the whole arc or its first half, then for the second half.
  const springs = useRef<{ all: Spring[]; broken: boolean } | null>(null);

  const start = Math.max(0, children.indexOf(from));
  const end = children.indexOf(to, start + from.length);
  const found = children.includes(from) && end >= 0;

  const wake = useFrame(root, (frame) => {
    const state = springs.current;
    if (!state) return false;
    let resting = true;
    const values = state.all.map((spring) => {
      const value = spring.step(frame);
      resting &&= spring.resting;
      return value;
    });
    for (let part = 0; part < 2; part += 1) {
      const [x1, y1, x2, y2, rise] = values.slice(part * 5, part * 5 + 5) as [number, number, number, number, number];
      paths.current[part]?.setAttribute('d', part && !state.broken ? '' : slur(x1, y1, x2, y2, rise));
    }
    return !resting;
  });

  const measure = useEffectEvent(() => {
    const box = root.current?.getBoundingClientRect();
    const a = first.current?.getBoundingClientRect();
    const b = second.current?.getBoundingClientRect();
    if (!box || !a || !b) return;
    const rtl = getComputedStyle(root.current!).direction === 'rtl';
    const broken = Math.abs(a.top - b.top) > a.height / 2;
    const middle = (rect: DOMRect): number => rect.left - box.left + rect.width / 2;
    const top = (rect: DOMRect): number => rect.top - box.top - 1;
    const rise = (length: number): number => Math.min(32, 14 + Math.abs(length) * 0.13);
    // Left to right on screen, whichever way the words are read.
    const [left, right] = rtl ? [b, a] : [a, b];
    const open = rtl ? -8 : box.width + 8;
    const shut = rtl ? box.width + 8 : -8;
    // Half a slur runs from its word towards the margin and stays up there, open, as if it went on.
    const tail = (rect: DOMRect, edge: number): number[] => {
      const x = middle(rect);
      const far = edge > x ? Math.max(edge, x + 34) : Math.min(edge, x - 34);
      const low = [x, top(rect)] as const;
      const high = [far, top(rect) - 13] as const;
      const [one, two] = x < far ? [low, high] : [high, low];
      return [...one, ...two, 8];
    };
    const target = broken
      ? [...tail(a, open), ...tail(b, shut)]
      : [middle(left), top(left), middle(right), top(right), rise(middle(right) - middle(left)), ...tail(b, shut)];
    const state = springs.current;
    if (!state) {
      springs.current = { all: target.map((value, index) => createSpring(value, index % 5 === 4 ? { bounce: 0.7, duration: 560 } : { bounce: 0.38, duration: 480 }, 0.05)), broken };
    } else {
      // The arc cannot bend into two, so a break starts where it belongs and only its height springs.
      const jumps = state.broken !== broken;
      state.broken = broken;
      state.all.forEach((spring, index) => {
        if (jumps) spring.set(target[index]! - (index % 5 === 4 ? 10 : 0));
        // A moved word gives the arc a tug, and it flexes.
        else if (index % 5 === 4) spring.speed += Math.min(220, Math.abs(target[index - 2]! - state.all[index - 2]!.target) * 7);
        spring.target = target[index]!;
      });
    }
    wake(true);
  });

  /** The arc is sprung: a word that is touched plucks it. */
  const pluck = (): void => {
    for (const index of [4, 9]) {
      const rise = springs.current?.all[index];
      if (rise) rise.speed += 240;
    }
    wake();
  };

  const land = useEffectEvent(pluck);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(element);
    void document.fonts.ready.then(() => measure());
    // The pen lands on the second word, and the arc flexes.
    const landed = setTimeout(() => land(), 950);
    return () => {
      observer.disconnect();
      clearTimeout(landed);
    };
  }, [children, from, to]);

  return (
    <>
      <Style name="slur-link">{css}</Style>
      <p {...props} ref={root} className={classes('sp sp-slur-link', className)}>
        {found ? (
          <>
            {children.slice(0, start)}
            <span ref={first} className="sp-slur-link-word" onPointerEnter={pluck}>
              {from}
            </span>
            {children.slice(start + from.length, end)}
            <span ref={second} className="sp-slur-link-word" onPointerEnter={pluck}>
              {to}
            </span>
            {children.slice(end + to.length)}
          </>
        ) : (
          children
        )}
        <svg aria-hidden="true">
          {[0, 1].map((part) => (
            <path
              key={part}
              className="sp-slur-link-arc"
              ref={(element) => {
                paths.current[part] = element;
              }}
            />
          ))}
        </svg>
      </p>
    </>
  );
}
