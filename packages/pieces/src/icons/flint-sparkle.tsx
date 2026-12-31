'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** A four pointed star about its own middle. */
const star = (x: number, y: number, r: number): string => `M${x} ${y - r}Q${x + r * 0.16} ${y - r * 0.16} ${x + r} ${y}Q${x + r * 0.16} ${y + r * 0.16} ${x} ${y + r}Q${x - r * 0.16} ${y + r * 0.16} ${x - r} ${y}Q${x - r * 0.16} ${y - r * 0.16} ${x} ${y - r}Z`;

/** Where the flint and the steel meet. */
const SPOT = [21, 29] as const;
// Speed sideways and upward of each spark, chosen so most fly toward the third star.
const SPARKS = [[24, -34], [33, -24], [13, -40], [38, -6], [-12, -30], [20, -16], [29, -42], [-20, -6], [8, -22]] as const;
/** The path of one spark as keyframes: thrown, slowed by nothing, pulled down, turned the way it flies. */
const flight = ([sideways, up]: readonly [number, number]): Keyframe[] =>
  Array.from({ length: 9 }, (_, index) => {
    const time = (index / 8) * 0.62;
    const x = sideways * time;
    const y = up * time + 58 * time * time;
    const turn = (Math.atan2(up + 116 * time, sideways) * 180) / Math.PI;
    return { translate: `${x.toFixed(2)}px ${y.toFixed(2)}px`, rotate: `${turn.toFixed(1)}deg`, opacity: index === 8 ? 0 : 1, scale: `${(1 - index / 12).toFixed(2)} 1` };
  });

/** When the two strikes land, in milliseconds. */
const FIRST = 200;
const SECOND = 520;
const TIME = 900;

const css = `
.sp-flint-sparkle{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:26%;background:var(--sp-card);color:var(--sp-ink);transition:scale var(--sp-press)}
.sp-flint-sparkle:active{scale:.95}
.sp-flint-sparkle svg{width:90%;height:90%;overflow:visible;fill:currentColor;stroke:currentColor;stroke-width:1.6;stroke-linejoin:round;stroke-linecap:round}
[dir=rtl] .sp-flint-sparkle svg{scale:-1 1}
.sp-flint-sparkle-part{transform-box:fill-box;transform-origin:50% 50%}
.sp-flint-sparkle-new{fill:var(--sp-8);stroke:var(--sp-8);scale:.4;opacity:0;transform-box:fill-box;transform-origin:50% 50%}
.sp-flint-sparkle-new[data-lit]{scale:1;opacity:1}
.sp-flint-sparkle-spark{fill:none;stroke:var(--sp-8);stroke-width:3;opacity:0;transform-origin:${SPOT[0]}px ${SPOT[1]}px}
@media (prefers-reduced-motion:reduce){.sp-flint-sparkle{transition:none}}
@media (forced-colors:active){.sp-flint-sparkle svg,.sp-flint-sparkle svg *{fill:ButtonText;stroke:ButtonText}.sp-flint-sparkle-spark{fill:none}}
`;

export interface FlintSparkleProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** Called when the third star catches. */
  onLit?: () => void;
}

/** A button for a generated answer: two sparkles are struck together like flint and steel until a third one catches. */
export function FlintSparkle({ size = 48, label = 'Ask', onLit, onClick, className, style, ...props }: FlintSparkleProps) {
  const [lit, setLit] = useState(false);
  const big = useRef<SVGPathElement>(null);
  const small = useRef<SVGPathElement>(null);
  const born = useRef<SVGPathElement>(null);
  const sparks = useRef<SVGGElement>(null);
  const busy = useRef(false);

  const strike = (): void => {
    if (busy.current) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setLit(true);
      onLit?.();
      return;
    }
    busy.current = true;
    setLit(false);
    const at = (...moments: number[]): number[] => moments.map((ms) => ms / TIME);
    // Back, strike, glance off, back further, strike harder, recoil.
    big.current?.animate(
      { translate: ['0px 0px', '3px -3px', '-4px 4px', '1px -2px', '4px -4.5px', '-5px 5px', '2px -2px', '0px 0px'], rotate: ['0deg', '14deg', '-16deg', '-4deg', '24deg', '-24deg', '6deg', '0deg'], scale: ['1', '1', '.9 1.06', '1', '1', '.84 1.1', '1.04', '1'], offset: at(0, 130, FIRST, 270, 430, SECOND, 640, TIME), easing: ['ease-out', 'cubic-bezier(.6,0,1,.6)', 'ease-out', 'ease-in-out', 'cubic-bezier(.6,0,1,.5)', 'ease-out', 'ease-in-out', 'linear'] },
      { duration: TIME },
    );
    small.current?.animate(
      { translate: ['0px 0px', '-1px 1px', '-2px 2px', '0px 0px', '-1px 1px', '-3px 3px', '1px -1px', '0px 0px'], rotate: ['0deg', '0deg', '-24deg', '6deg', '0deg', '-50deg', '8deg', '0deg'], offset: at(0, 190, FIRST + 40, 330, 510, SECOND + 60, 700, TIME) },
      { duration: TIME },
    );
    Array.from(sparks.current?.children ?? []).forEach((spark, index) => {
      // The first strike only throws a couple. The second one does it.
      if (index < 3) spark.animate(flight(SPARKS[index + 4] ?? [0, 0]), { duration: 280, delay: FIRST });
      else spark.animate(flight(SPARKS[index - 3] ?? [0, 0]), { duration: 500 + (index % 3) * 70, delay: SECOND });
    });
    born.current?.animate({ scale: ['0', '0', '1.5', '.85', '1'], rotate: ['-90deg', '-90deg', '10deg', '-4deg', '0deg'], opacity: [0, 1, 1, 1, 1], offset: [0, 0.01, 0.55, 0.8, 1] }, { duration: 420, delay: SECOND + 230, fill: 'backwards' });
    setTimeout(() => {
      setLit(true);
      onLit?.();
    }, SECOND + 230);
    setTimeout(() => (busy.current = false), TIME + 100);
  };

  return (
    <>
      <Style name="flint-sparkle">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={label}
        className={classes('sp sp-flint-sparkle', className)}
        style={{ ['--size' as string]: `${size}px`, ...style }}
        onClick={(event) => {
          onClick?.(event);
          strike();
        }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path ref={big} className="sp-flint-sparkle-part" d={star(29, 20, 15)} />
          <path ref={small} className="sp-flint-sparkle-part" d={star(12, 36, 8)} />
          <path ref={born} className="sp-flint-sparkle-new" data-lit={lit || undefined} d={star(39, 40, 7)} />
          <g ref={sparks}>
            {Array.from({ length: 12 }, (_, index) => (
              <path key={index} className="sp-flint-sparkle-spark" d={`M${SPOT[0]} ${SPOT[1]}h${index % 2 ? 6 : 3.5}`} />
            ))}
          </g>
        </svg>
      </button>
    </>
  );
}
