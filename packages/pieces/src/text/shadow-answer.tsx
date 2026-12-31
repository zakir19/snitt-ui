'use client';

import { useLayoutEffect, useRef, type ComponentProps, type PointerEvent } from 'react';
import { letters, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - the sun is in the sky, where left and right do not change with the language.
const css = `
.sp-shadow-answer{position:relative;display:block;container-type:inline-size;overflow:clip;border-radius:14px;background:var(--sp-card);text-align:center;touch-action:pan-y}
.sp-shadow-answer-stage{display:block;padding:1.15em 0 .3em;font-size:min(1em,calc(100cqi / (var(--n)*.8 + 1.4)));letter-spacing:.02em;direction:ltr}
.sp-shadow-answer-row,.sp-shadow-answer-floor{display:flex;justify-content:center;line-height:.76}
.sp-shadow-answer-row{position:relative;z-index:1}
.sp-shadow-answer-ground{position:relative;display:block;height:1.55em;margin-top:.03em;border-top:2px solid var(--sp-edge);background:var(--sp-soft)}
.sp-shadow-answer-floor{padding-top:.04em;color:var(--sp-quiet);transform-origin:50% 0;transform:skewX(var(--skew)) scale(var(--fit,1),var(--len));transition:transform 320ms var(--sp-out);animation:sp-shadow-answer-cast 1100ms var(--sp-both) 250ms backwards}
.sp-shadow-answer-sun{position:absolute;z-index:2;top:.14em;left:calc(var(--u)*(100% - 1em) + .5em);width:.3em;height:.3em;margin-left:-.15em;border-radius:50%;background:var(--sp-tone);translate:0 var(--high);transition:left 320ms var(--sp-out),translate 320ms var(--sp-out);pointer-events:none}
.sp-shadow-answer input{position:absolute;z-index:3;inset-inline:.35em;top:0;height:max(44px,.9em);width:calc(100% - .7em);opacity:0;direction:ltr;cursor:ew-resize}
.sp-shadow-answer:has(input:focus-visible) .sp-shadow-answer-sun{outline:2px solid var(--sp-ring);outline-offset:4px}
@keyframes sp-shadow-answer-cast{from{transform:skewX(0deg) scale(var(--fit,1),0)}}
@media (prefers-reduced-motion:reduce){.sp-shadow-answer-floor,.sp-shadow-answer-sun{transition:none;animation:none}}
`;

/** The sun from 0 (low on the left) to 1 (low on the right): where it is and what it casts. */
function sky(u: number): Record<`--${string}`, string> {
  const side = Math.abs(u - 0.5) * 2;
  return {
    '--u': u.toFixed(3),
    '--high': `${(side * side * 0.45).toFixed(3)}em`,
    '--skew': `${((0.5 - u) * 72).toFixed(1)}deg`,
    '--len': (0.95 + side * 0.65).toFixed(3),
  };
}

export interface ShadowAnswerProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The word that stands. Capitals, and about as many as in the shadow, look best. */
  children: string;
  /** The word its shadow spells. */
  shadow: string;
  /** Where the sun starts, from 0 on the left to 1 on the right. */
  sun?: number;
}

/** A word whose shadow says something else. Move the sun and the shadow swings and stretches under the letters. */
export function ShadowAnswer({ children, shadow, sun = 0.22, className, style, ...props }: ShadowAnswerProps) {
  const root = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const count = Math.max(letters(children).length, letters(shadow).length);

  // A shadow is as wide as what casts it, however wide its own letters are.
  useLayoutEffect(() => {
    const fit = (): void => {
      const [word, cast] = root.current?.querySelectorAll<HTMLElement>('[data-word]') ?? [];
      if (word && cast?.offsetWidth) root.current?.style.setProperty('--fit', (word.offsetWidth / cast.offsetWidth).toFixed(3));
    };
    fit();
    void document.fonts.ready.then(fit);
  }, [children, shadow]);

  const move = (u: number): void => {
    for (const [name, value] of Object.entries(sky(u))) root.current?.style.setProperty(name, value);
  };
  const follow = ({ clientX }: PointerEvent): void => {
    const box = root.current?.getBoundingClientRect();
    if (!box || !input.current) return;
    const u = Math.min(1, Math.max(0, (clientX - box.left) / box.width));
    input.current.value = String(Math.round(u * 100));
    move(u);
  };

  return (
    <>
      <Style name="shadow-answer">{css}</Style>
      <span {...props} ref={root} onPointerMove={follow} onPointerDown={follow} className={classes('sp sp-shadow-answer', className)} style={{ ...vars({ ...sky(sun), '--n': count }), ...style }}>
        <span className="sp-sr">{`${children}. Its shadow reads ${shadow}.`}</span>
        <span className="sp-shadow-answer-stage">
          <span className="sp-shadow-answer-sun" aria-hidden="true" />
          <span className="sp-shadow-answer-row" aria-hidden="true">
            <span data-word="">{children}</span>
          </span>
          <span className="sp-shadow-answer-ground" aria-hidden="true">
            <span className="sp-shadow-answer-floor">
              <span data-word="">{shadow}</span>
            </span>
          </span>
        </span>
        <input ref={input} type="range" min={0} max={100} step={5} defaultValue={Math.round(sun * 100)} aria-label="Position of the sun" onChange={(event) => move(Number(event.target.value) / 100)} />
      </span>
    </>
  );
}
