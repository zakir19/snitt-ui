import type { ComponentProps } from 'react';
import { Split, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-pendulum-rank{display:block;text-align:center;line-height:1}
.sp-pendulum-rank .sp-word{position:relative;padding-block:.95em .1em;margin-block:.12em;margin-inline:.14em;border-top:.07em solid var(--sp-ink);perspective:9em;perspective-origin:50% 0}
.sp-pendulum-rank-bob>span{display:block;animation:sp-pendulum-rank-face var(--time) both;animation-timing-function:inherit}
.sp-pendulum-rank-bob{position:relative;transform-style:preserve-3d;transform-origin:50% -.95em;animation:sp-pendulum-rank-swing var(--time) both}
.sp-pendulum-rank-bob::before{content:'';position:absolute;top:-.95em;inset-inline-start:calc(50% - .75px);width:1.5px;height:calc(.95em + var(--reach));background:var(--sp-edge)}
@keyframes sp-pendulum-rank-swing{from{rotate:x 58deg}to{rotate:x 0deg}}
@keyframes sp-pendulum-rank-face{from{rotate:x -58deg}to{rotate:x 0deg}}
@media (prefers-reduced-motion:reduce){.sp-pendulum-rank-bob,.sp-pendulum-rank-bob>span{animation:none}}
`;

const SAMPLES = 160;
/** Letters that reach up high. The others hang on a longer string. */
const TALL = /[A-ZÅÄÖ0-9bdfhijklt'"!?]/;

/**
 * The swing of one pendulum as an easing curve. Each makes a whole number of
 * half swings and a half, so all of them pass straight down at the very end,
 * where the swing has also died out.
 */
function swing(halfSwings: number): string {
  const points = Array.from({ length: SAMPLES + 1 }, (_, step) => {
    const u = step / SAMPLES;
    return (1 - Math.cos(Math.PI * (halfSwings + 0.5) * u) * (1 - u ** 3)).toFixed(3);
  });
  return `linear(${points.join(',')})`;
}

export interface PendulumRankProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The heading to hang up. A few short words read best. */
  children: string;
  /** How long the swinging lasts, in milliseconds. */
  duration?: number;
}

/** Letters hung from a beam, each on a slightly quicker swing than the last. They snake, and all come to rest in the same instant. */
export function PendulumRank({ children, duration = 3200, className, style, ...props }: PendulumRankProps) {
  return (
    <>
      <Style name="pendulum-rank">{css}</Style>
      <span dir="auto" {...props} className={classes('sp sp-pendulum-rank', className)} style={{ ...vars({ '--time': `${duration}ms` }), ...style }}>
        <Split
          render={({ text, index }) => (
            <span className="sp-letter sp-pendulum-rank-bob" style={{ ...vars({ '--reach': TALL.test(text) ? '.19em' : '.37em' }), animationTimingFunction: swing(5 + (index % 14)) }}>
              {/* Turned back by the same angle, so the letter keeps facing you like a weight on a string. */}
              <span>{text}</span>
            </span>
          )}
        >
          {children}
        </Split>
      </span>
    </>
  );
}
