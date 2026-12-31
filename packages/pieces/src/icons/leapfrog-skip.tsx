'use client';

import { useRef, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-leapfrog-skip{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:50%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-leapfrog-skip:active{scale:.94}
.sp-leapfrog-skip svg{width:76%;height:76%;overflow:visible;fill:currentColor;stroke:currentColor;stroke-width:3;stroke-linejoin:round}
[dir=rtl] .sp-leapfrog-skip svg{scale:-1 1}
.sp-leapfrog-skip-frog{transform-box:fill-box;transform-origin:50% 100%}
@media (prefers-reduced-motion:reduce){.sp-leapfrog-skip{transition:none}}
@media (forced-colors:active){.sp-leapfrog-skip svg{fill:ButtonText;stroke:ButtonText}}
`;

export interface LeapfrogSkipProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
}

/** A next track button where the rear triangle vaults over the front one, which ducks to let it past. */
export function LeapfrogSkip({ size = 48, label = 'Next track', onClick, className, style, ...props }: LeapfrogSkipProps) {
  const rear = useRef<SVGPathElement>(null);
  const front = useRef<SVGPathElement>(null);
  const mark = useRef<SVGGElement>(null);

  const leap = (): void => {
    // Both end one step back from where they began, so the swapped pair looks like the first one.
    const time = { duration: 720, easing: 'linear' };
    for (const part of [rear.current, front.current]) part?.getAnimations().forEach((old) => old.cancel());
    animate(
      rear.current,
      {
        translate: ['0px 0px', '-1px 1px', '4px -14px', '16px -21px', '28px -13px', '32px 0px', '32px 0px', '32px 0px'],
        scale: ['1 1', '1.18 .76', '.86 1.18', '1.05 .96', '.9 1.12', '1.22 .72', '.96 1.05', '1 1'],
        rotate: ['0deg', '-6deg', '-12deg', '6deg', '18deg', '0deg', '0deg', '0deg'],
        fill: ['currentColor', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'currentColor'],
        stroke: ['currentColor', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'var(--sp-tone)', 'currentColor'],
        offset: [0, 0.12, 0.24, 0.36, 0.48, 0.58, 0.68, 1],
      },
      time,
    );
    animate(front.current, { translate: ['0px 0px', '0px 0px', '0px 7px', '0px 7px', '0px -2px', '0px 0px', '0px 0px'], scale: ['1 1', '1 1', '1.12 .7', '1.12 .7', '.94 1.08', '1 1', '1 1'], offset: [0, 0.1, 0.28, 0.44, 0.6, 0.7, 1] }, time);
    // Then the whole pair steps back to its marks.
    animate(mark.current, { translate: ['0px 0px', '0px 0px', '-17px 0px', '-15.4px 0px', '-16px 0px'], offset: [0, 0.62, 0.84, 0.92, 1] }, { duration: 720, easing: 'ease-in-out' });
  };

  return (
    <>
      <Style name="leapfrog-skip">{css}</Style>
      <button {...props} type="button" aria-label={label} className={classes('sp sp-leapfrog-skip', className)} style={{ ['--size' as string]: `${size}px`, ...style }} onClick={(event) => { onClick?.(event); leap(); }}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <g ref={mark}>
            <path ref={front} className="sp-leapfrog-skip-frog" d="M25 16l13 8-13 8z" />
            <path ref={rear} className="sp-leapfrog-skip-frog" d="M9 16l13 8-13 8z" />
          </g>
        </svg>
      </button>
    </>
  );
}
