'use client';

import { useLayoutEffect, useRef, useState, type ComponentProps, type KeyboardEvent } from 'react';
import { hash } from '../kit/random.ts';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-boil-down{display:grid;gap:20px;text-align:start}
.sp-boil-down-pot{display:grid;line-height:1.45}
.sp-boil-down-pot>span{grid-area:1/1}
.sp-boil-down-full{visibility:hidden}
.sp-boil-down-text{position:relative}
.sp-boil-down-word{display:inline-block;transform-origin:50% 100%}
.sp-boil-down-word[data-gone]{position:absolute;opacity:0;pointer-events:none}
.sp-boil-down-heat{display:grid;grid-template-columns:auto 1fr auto;align-items:center;gap:12px;font-size:14px;font-weight:600;letter-spacing:0;line-height:1.2}
.sp-boil-down-heat output{min-width:4.6em;text-align:end;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-boil-down input{appearance:none;width:100%;height:44px;cursor:pointer;touch-action:pan-y}
.sp-boil-down input::-webkit-slider-runnable-track{height:8px;border-radius:4px;background:linear-gradient(90deg,var(--sp-tone) var(--at),var(--sp-soft) var(--at))}
.sp-boil-down input::-webkit-slider-thumb{appearance:none;width:24px;height:24px;margin-top:-8px;border:3px solid var(--sp-tone);border-radius:50%;background:var(--sp-card)}
.sp-boil-down input::-moz-range-track{height:8px;border-radius:4px;background:var(--sp-soft)}
.sp-boil-down input::-moz-range-progress{height:8px;border-radius:4px;background:var(--sp-tone)}
.sp-boil-down input::-moz-range-thumb{width:18px;height:18px;border:3px solid var(--sp-tone);border-radius:50%;background:var(--sp-card)}
[dir=rtl] .sp-boil-down input::-webkit-slider-runnable-track{background:linear-gradient(-90deg,var(--sp-tone) var(--at),var(--sp-soft) var(--at))}
`;

/** Text that stays, or text that boils off once the heat reaches 1, 2 or 3. */
export type Part = string | readonly [text: string, boilsAt: 1 | 2 | 3];

export interface BoilDownProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The long sentence in order. Plain strings are the short version that is left at the end. */
  parts: readonly Part[];
  /** Name of the slider. */
  label?: string;
  /** Unit of the count beside the slider. */
  unit?: string;
}

interface Place {
  x: number;
  y: number;
  gone: boolean;
}

/** A long sentence over a heat slider. Turn it up and the filler evaporates, and what is left closes ranks into the short version. */
export function BoilDown({ parts, label = 'Heat', unit = 'words', className, ...props }: BoilDownProps) {
  const words = parts.flatMap((part) => {
    const [text, at] = typeof part === 'string' ? [part, 4] : part;
    return text.split(/\s+/).filter(Boolean).map((word) => ({ word, at }));
  });
  const [value, setValue] = useState(0);
  const level = Math.round(value / 10);
  const first = words.findIndex(({ at }) => at > level);
  const left = words.filter(({ at }) => at > level).length;
  const pot = useRef<HTMLSpanElement>(null);
  const places = useRef<Place[]>([]);

  useLayoutEffect(() => {
    const elements = [...(pot.current?.children ?? [])] as HTMLElement[];
    const before = places.current;
    const boiled = elements.some((element, index) => element.hasAttribute('data-gone') && before[index]?.gone === false);
    places.current = elements.map((element, index) => {
      const old = before[index];
      const gone = element.hasAttribute('data-gone');
      // A boiled word leaves the line, so it is pinned to where it last stood.
      element.style.left = gone && old ? `${old.x}px` : '';
      element.style.top = gone && old ? `${old.y}px` : '';
      const now = { x: element.offsetLeft, y: element.offsetTop, gone };
      if (!old) return now;
      const chance = hash(index, 3);
      if (gone && !old.gone) {
        const drift = (hash(index, 8) - 0.5) * 30;
        animate(
          element,
          { opacity: [1, 0.2, 0], translate: ['0 0', `${drift * 0.3}px -14px`, `${drift}px -58px`], scale: ['1', '1.04 1.16', '.7 1.7'], filter: ['blur(0px)', 'blur(0px)', 'blur(3px)'], color: ['var(--sp-ink)', 'var(--sp-tone-ink)', 'var(--sp-tone-ink)'] },
          { duration: 480, easing: 'cubic-bezier(.3,0,.7,1)', delay: chance * 100, fill: 'backwards' },
        );
      } else if (!gone && old.gone) {
        animate(element, { opacity: [0, 1], translate: ['0 -30px', '0 0'], filter: ['blur(3px)', 'blur(0px)'] }, { spring: 'settle', delay: 180 + chance * 160, fill: 'backwards' });
      } else if (!gone) {
        // Start from where the word is on screen. A quick drag interrupts the last step half way.
        const [dx = 0, dy = 0] = getComputedStyle(element).translate.split(' ').map((part) => Number.parseFloat(part) || 0);
        for (const running of element.getAnimations()) running.cancel();
        const x = old.x + dx - now.x;
        const y = old.y + dy - now.y;
        const delay = boiled ? 260 : 0;
        if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return now;
        if (Math.abs(y) < 4) animate(element, { translate: [`${x}px ${y}px`, '0 0'] }, { spring: 'move', delay, fill: 'backwards' });
        // To another line it would plough through the words between, so it leaves here and arrives there.
        else animate(element, { translate: [`${x}px ${y}px`, `${x}px ${y - 8}px`, '0 8px', '0 0'], opacity: [1, 0, 0, 1], offset: [0, 0.4, 0.4, 1] }, { duration: 420, easing: 'linear', delay: delay + index * 4, fill: 'backwards' });
      }
      return now;
    });
  }, [level]);

  /** An arrow key is one whole step of heat, not a tenth of one. */
  const step = (event: KeyboardEvent<HTMLInputElement>): void => {
    const side = getComputedStyle(event.currentTarget).direction === 'rtl' ? -1 : 1;
    const way = { ArrowUp: 1, ArrowDown: -1, ArrowRight: side, ArrowLeft: -side }[event.key];
    if (!way) return;
    event.preventDefault();
    setValue((old) => Math.min(30, Math.max(0, (Math.round(old / 10) + way) * 10)));
  };

  return (
    <>
      <Style name="boil-down">{css}</Style>
      <div {...props} className={classes('sp sp-boil-down', className)}>
        <span className="sp-boil-down-pot" dir="auto">
          {/* The whole sentence, unseen, holds the height so the slider never moves under your finger. */}
          <span className="sp-boil-down-full" aria-hidden="true">
            {words.map(({ word }, index) => (
              <span key={index} className="sp-word">{`${word} `}</span>
            ))}
          </span>
          <span ref={pot} className="sp-boil-down-text">
            {words.map(({ word, at }, index) => (
              <span key={index} className="sp-word sp-boil-down-word" data-gone={at <= level || undefined} aria-hidden={at <= level || undefined}>
                {index === first ? word.charAt(0).toUpperCase() + word.slice(1) : word}
                {' '}
              </span>
            ))}
          </span>
        </span>
        <label className="sp-boil-down-heat">
          {label}
          <input type="range" min={0} max={30} value={value} aria-valuetext={`${left} ${unit}`} style={vars({ '--at': `${(value / 30) * 100}%` })} onChange={(event) => setValue(Number(event.target.value))} onKeyDown={step} />
          <output dir="auto">{`${left} ${unit}`}</output>
        </label>
      </div>
    </>
  );
}
