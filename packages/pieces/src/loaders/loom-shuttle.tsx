import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const ROWS = 6;
const TURN = 460;

const css = `
.sp-loom-shuttle{--all:${ROWS * TURN * 2}ms;position:relative;display:block;width:88px;height:64px;overflow:clip;border-block:4px solid var(--sp-ink);background:repeating-linear-gradient(90deg,var(--sp-line) 0 2px,transparent 2px 8px) 3px 0}
.sp-loom-shuttle-row{position:absolute;inset-inline:0;bottom:calc(var(--i)*9px + 2px);height:7px;background:repeating-linear-gradient(90deg,var(--sp-tone) 0 6px,transparent 6px 8px,var(--sp-tone) 8px 16px) calc(var(--i)*8px) 0;clip-path:inset(0 100% 0 0);animation:sp-loom-shuttle-weave var(--all) calc(var(--i)*${TURN}ms) infinite both}
.sp-loom-shuttle-row:nth-child(even){animation-name:sp-loom-shuttle-back}
.sp-loom-shuttle-boat{position:absolute;bottom:1px;left:0;width:20px;height:9px;border-radius:50%/50%;background:var(--sp-ink);animation:sp-loom-shuttle-run ${TURN * 2}ms cubic-bezier(.6,0,.4,1) infinite,sp-loom-shuttle-climb var(--all) steps(${ROWS},end) infinite}
@keyframes sp-loom-shuttle-weave{0%{clip-path:inset(0 100% 0 0);animation-timing-function:cubic-bezier(.6,0,.4,1)}${(100 / ROWS / 2).toFixed(3)}%{clip-path:inset(0)}50%{clip-path:inset(0);translate:0 0;opacity:1}62%{translate:0 0;opacity:0}62.01%,100%{clip-path:inset(0 100% 0 0);opacity:0}}
@keyframes sp-loom-shuttle-back{0%{clip-path:inset(0 0 0 100%);animation-timing-function:cubic-bezier(.6,0,.4,1)}${(100 / ROWS / 2).toFixed(3)}%{clip-path:inset(0)}50%{clip-path:inset(0);opacity:1}62%{opacity:0}62.01%,100%{clip-path:inset(0 0 0 100%);opacity:0}}
@keyframes sp-loom-shuttle-run{0%{translate:-22px 0}50%{translate:90px 0}100%{translate:-22px 0}}
@keyframes sp-loom-shuttle-climb{0%{transform:translateY(0)}50%,100%{transform:translateY(-${ROWS * 9}px)}}
@media (prefers-reduced-motion:reduce){.sp-loom-shuttle-row{animation:none;clip-path:none;opacity:calc(1 - var(--i)*.15)}.sp-loom-shuttle-boat{animation:none;transform:translateY(-${(ROWS - 1) * 9}px);left:34px}}
`;

export interface LoomShuttleProps extends ComponentProps<'span'> {
  /** Read out by screen readers. */
  label?: string;
}

/** Something is being made: a shuttle runs to and fro and leaves a row of cloth each time. */
export function LoomShuttle({ label = 'Loading', className, ...props }: LoomShuttleProps) {
  return (
    <>
      <Style name="loom-shuttle">{css}</Style>
      <span role="status" {...props} className={classes('sp sp-loom-shuttle', className)}>
        {Array.from({ length: ROWS }, (_, index) => (
          <span key={index} className="sp-loom-shuttle-row" style={vars({ '--i': index })} />
        ))}
        {/* lint-ok: physical - a shuttle goes both ways, so there is no start side */}
        <span className="sp-loom-shuttle-boat" />
        <span className="sp-sr">{label}</span>
      </span>
    </>
  );
}
