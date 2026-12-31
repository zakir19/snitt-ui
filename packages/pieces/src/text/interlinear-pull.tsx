'use client';

import { useEffect, useRef, type ComponentProps, type KeyboardEvent } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-interlinear-pull{display:block;container-type:inline-size;border-radius:14px;background:var(--sp-card);text-align:center}
.sp-interlinear-pull-stage{position:relative;display:block;padding:24px 8px 14px;font-size:min(1em,7cqi);direction:ltr}
.sp-interlinear-pull-row{display:flex;justify-content:center;gap:.26em;white-space:nowrap;line-height:1.3}
.sp-interlinear-pull-row[data-under]{margin-top:2.9em;color:var(--sp-quiet);font-weight:500}
.sp-interlinear-pull-row[data-under]>span{opacity:0}
.sp-interlinear-pull svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible}
.sp-interlinear-pull path{fill:none;stroke:var(--sp-edge);stroke-width:1.5;stroke-linecap:round;opacity:0}
.sp-interlinear-pull path[data-moved]{stroke:var(--sp-tone);stroke-width:2}
.sp-interlinear-pull-handle{display:grid;justify-items:center;gap:2px;padding:0 16px 12px}
.sp-interlinear-pull-hint{font-size:14px;font-weight:500;color:var(--sp-quiet);letter-spacing:0;line-height:1.3}
.sp-interlinear-pull input{appearance:none;width:min(100%,260px);height:44px;cursor:grab;touch-action:pan-y}
.sp-interlinear-pull input:active{cursor:grabbing}
.sp-interlinear-pull input::-webkit-slider-runnable-track{height:4px;border-radius:2px;background:var(--sp-line)}
.sp-interlinear-pull input::-webkit-slider-thumb{appearance:none;width:52px;height:28px;margin-top:-12px;border-radius:14px;background:repeating-linear-gradient(90deg,var(--sp-paper) 0 2px,transparent 2px 6px) center/14px 12px no-repeat var(--sp-ink)}
.sp-interlinear-pull input::-moz-range-track{height:4px;background:var(--sp-line)}
.sp-interlinear-pull input::-moz-range-thumb{width:52px;height:28px;border:0;border-radius:14px;background:var(--sp-ink)}
[dir=rtl] .sp-interlinear-pull input{direction:ltr}
`;

export interface InterlinearPullProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The sentence, word by word. */
  source: readonly string[];
  /** The translation, word by word, in its own order. */
  target: readonly string[];
  /** For every word of the sentence, the place of its partner in the translation. */
  pairs: readonly number[];
  /** Language of the sentence, such as "sv". */
  lang?: string;
  /** What stands above the handle, and its name. */
  hint?: string;
}

/** Pull the handle and the line opens up: every word makes room, its translation appears underneath and a thin tie joins the two. */
export function InterlinearPull({ source, target, pairs, lang, hint = 'Pull to translate', className, ...props }: InterlinearPullProps) {
  const stage = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const spring = useRef(createSpring(0, 'settle'));

  const lay = (open: number): void => {
    const element = stage.current;
    const [upper, lower] = (element?.querySelectorAll<HTMLElement>('.sp-interlinear-pull-row') ?? []);
    if (!element || !upper || !lower) return;
    const spread = (row: HTMLElement) => {
      const words = [...row.children] as HTMLElement[];
      const used = words.reduce((sum, word) => sum + word.offsetWidth, 0);
      const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
      // Open as far as there is room for, and no farther than looks like one sentence.
      const extra = Math.max(0, Math.min(22, (element.offsetWidth - 24 - used) / Math.max(1, words.length - 1) - gap));
      return words.map((word, index) => {
        const shift = (index - (words.length - 1) / 2) * extra * open;
        word.style.translate = `${shift.toFixed(2)}px 0`;
        return { word, middle: word.offsetLeft + word.offsetWidth / 2 + shift };
      });
    };
    const above = spread(upper);
    const below = spread(lower);
    const shown = Math.min(1, Math.max(0, (open - 0.35) / 0.6));
    for (const { word } of below) {
      word.style.opacity = shown.toFixed(3);
      word.style.translate += ` ${((shown - 1) * 16).toFixed(2)}px`;
    }
    element.querySelectorAll('path').forEach((tie, index) => {
      const from = above[index];
      const to = below[pairs[index] ?? 0];
      if (!from || !to) return;
      const top = from.word.offsetTop + from.word.offsetHeight + 1;
      const grown = Math.min(1, open * 1.15);
      const end = top + (to.word.offsetTop - 2 - top) * grown;
      const x = from.middle + (to.middle - from.middle) * grown;
      const half = (top + end) / 2;
      tie.setAttribute('d', `M${from.middle} ${top}C${from.middle} ${half} ${x} ${half} ${x} ${end}`);
      tie.style.opacity = String(Math.min(1, open * 4));
    });
  };

  const wake = useFrame(stage, (frame) => {
    const weight = spring.current;
    lay(Math.min(1, Math.max(0, weight.step(frame))));
    return !weight.resting;
  });

  useEffect(() => {
    const element = stage.current;
    if (!element) return;
    const observer = new ResizeObserver(() => wake());
    observer.observe(element);
    return () => observer.disconnect();
  }, [wake]);

  /** Under the finger it follows at once. */
  const pull = (value: number): void => {
    spring.current.set(value / 100);
    lay(value / 100);
  };
  /** Let go and it goes all the way, open or shut. */
  const letGo = (): void => {
    const open = spring.current.value > 0.3;
    spring.current.target = open ? 1 : 0;
    if (input.current) input.current.value = open ? '100' : '0';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) pull(open ? 100 : 0);
    else wake();
  };

  /** One press opens or shuts it: a hundred small steps would be no use to anyone. */
  const press = (event: KeyboardEvent<HTMLInputElement>): void => {
    const open = ['ArrowRight', 'ArrowUp', 'End', 'PageUp'].includes(event.key);
    if (!open && !['ArrowLeft', 'ArrowDown', 'Home', 'PageDown'].includes(event.key)) return;
    event.preventDefault();
    spring.current.target = open ? 1 : 0;
    event.currentTarget.value = open ? '100' : '0';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) pull(open ? 100 : 0);
    else wake();
  };

  return (
    <>
      <Style name="interlinear-pull">{css}</Style>
      <div {...props} className={classes('sp sp-interlinear-pull', className)}>
        <span className="sp-sr">{`${source.join(' ')}. In translation: ${target.join(' ')}.`}</span>
        <span ref={stage} className="sp-interlinear-pull-stage" aria-hidden="true">
          <span className="sp-interlinear-pull-row" lang={lang}>
            {source.map((word, index) => (
              <span key={index}>{word}</span>
            ))}
          </span>
          <span className="sp-interlinear-pull-row" data-under="">
            {target.map((word, index) => (
              <span key={index}>{word}</span>
            ))}
          </span>
          <svg>
            {source.map((word, index) => (
              <path key={index} data-moved={Math.abs((pairs[index] ?? index) - index) > 1 || undefined} />
            ))}
          </svg>
        </span>
        <label className="sp-interlinear-pull-handle">
          <span className="sp-interlinear-pull-hint">{hint}</span>
          <input ref={input} type="range" min={0} max={100} defaultValue={0} data-grab="" onChange={(event) => pull(Number(event.target.value))} onPointerUp={letGo} onPointerCancel={letGo} onKeyDown={press} />
        </label>
      </div>
    </>
  );
}
