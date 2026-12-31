'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** Stones from the ground up: width, height, how far off centre, and how lopsided. */
const STONES = [
  [62, 19, 0, 0],
  [50, 17, -2, 1],
  [42, 16, 3, 2],
  [33, 14, -2, 3],
  [25, 13, 2, 4],
  [18, 11, -1, 5],
  [13, 9, 1, 6],
] as const;

/** A river stone: four curves that do not quite agree with each other. */
function stone(wide: number, high: number, kind: number): string {
  const [w, h] = [wide / 2, high / 2];
  const tilt = ((kind % 3) - 1) * h * 0.25;
  return `M${-w} ${tilt}C${-w} ${-h * 0.9} ${-w * 0.45} ${-h * 1.15} ${w * 0.1} ${-h}S${w} ${-h * 0.55} ${w} ${-tilt}S${w * 0.55} ${h} ${-w * 0.05} ${h}S${-w} ${h * 0.75} ${-w} ${tilt}Z`;
}

const css = `
.sp-cairn-next{position:relative;display:flex;align-items:center;justify-content:space-between;width:min(100%,292px);height:96px;padding:0;padding-inline:22px 118px;border-radius:14px;background:var(--sp-card);border:1px solid transparent;box-shadow:inset 0 0 0 1.5px var(--sp-edge);text-align:start;font-size:19px;font-weight:700;transition:scale var(--sp-press)}
.sp-cairn-next:active{scale:.97}
.sp-cairn-next small{display:block;font-size:13px;font-weight:500;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-cairn-next svg{position:absolute;inset-inline-end:14px;bottom:10px;width:106px;height:179px;overflow:visible;pointer-events:none}
.sp-cairn-next path{fill:color-mix(in oklab,var(--sp-ink) var(--mix),var(--sp-card));stroke:var(--sp-ink);stroke-width:1.500;stroke-linejoin:round;transform-box:fill-box;transform-origin:50% 100%}
.sp-cairn-next[data-moved] path[data-top]{animation:sp-cairn-next-drop 900ms both}
.sp-cairn-next[data-moved] path[data-under]{animation:sp-cairn-next-bear 900ms both}
.sp-cairn-next-gone{opacity:0;animation:sp-cairn-next-topple 420ms cubic-bezier(.5,0,.8,.6) calc(var(--i)*30ms) both}
@keyframes sp-cairn-next-drop{0%{translate:0 -46px;rotate:-13deg;opacity:0;animation-timing-function:cubic-bezier(.5,0,.9,.6)}10%{opacity:1}30%{translate:0 0;rotate:-8deg;scale:1.08 .86;animation-timing-function:cubic-bezier(.3,.7,.6,1)}42%{translate:0 -4px;rotate:7deg;scale:.98 1.03}55%{translate:0 0;rotate:-5deg;scale:1}68%{rotate:3deg}80%{rotate:-1.800deg}90%{rotate:.800deg}100%{translate:0 0;rotate:0deg}}
@keyframes sp-cairn-next-bear{0%,29%{translate:0 0;scale:1}37%{translate:0 1.500px;scale:1.05 .9}55%{translate:0 0;scale:1}}
@keyframes sp-cairn-next-topple{from{opacity:1}to{translate:calc(var(--side)*34px) 40px;rotate:calc(var(--side)*80deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-cairn-next{transition:none}.sp-cairn-next[data-moved] path[data-top]{animation:sp-cairn-next-show 200ms both}.sp-cairn-next[data-moved] path[data-under],.sp-cairn-next-gone{animation:none}}
@keyframes sp-cairn-next-show{from{opacity:0}}
@media (forced-colors:active){.sp-cairn-next{border-color:ButtonText}.sp-cairn-next path{fill:Canvas;stroke:CanvasText}}
`;

export interface CairnNextProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button says while there are steps left. */
  label?: string;
  /** What it says once the cairn is finished. */
  done?: string;
  /** How many steps there are, up to seven. */
  steps?: number;
  /** How many are behind you at the start. */
  defaultStep?: number;
  /** Called with the number of steps completed. */
  onStepChange?: (step: number) => void;
}

/**
 * A next button that keeps count in stones. Each step sets one more on the
 * cairn beside the label, and it rocks before it comes to rest.
 */
export function CairnNext({ label = 'Next step', done = 'Start again', steps = 5, defaultStep = 0, onStepChange, onClick, className, type = 'button', ...props }: CairnNextProps) {
  const all = Math.min(STONES.length, Math.max(1, Math.round(steps)));
  const [state, setState] = useState({ step: Math.min(all, defaultStep), moved: false });
  const step = Math.min(all, state.step);
  // Where each stone rests: on top of everything under it.
  const rest = STONES.map(([, high], i) => 128 - STONES.slice(0, i).reduce((sum, [, below]) => sum + below - 1, 0) - high / 2);
  const stones = (count: number) => STONES.slice(0, count).map(([wide, high, off, kind]) => ({ d: stone(wide, high, kind), x: 38 + off, kind, mix: 12 + ((kind * 11) % 3) * 9 }));
  const status = `Step ${step} of ${all}`;

  return (
    <>
      <Style name="cairn-next">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-cairn-next', className)}
        data-moved={state.moved || undefined}
        onClick={(event) => {
          onClick?.(event);
          const next = step >= all ? 0 : step + 1;
          setState({ step: next, moved: true });
          onStepChange?.(next);
        }}
      >
        <span>
          {step >= all ? done : label}
          <small>{status}</small>
        </span>
        <svg viewBox="0 0 76 128" aria-hidden="true">
          <line x1="0" x2="76" y1="129" y2="129" stroke="var(--sp-edge)" strokeWidth="2" strokeLinecap="round" />
          {stones(step).map(({ d, x, kind, mix }, i) => (
            <g key={kind} transform={`translate(${x} ${rest[i]})`}>
              <path d={d} style={vars({ '--mix': `${mix}%` })} data-top={i === step - 1 || undefined} data-under={i === step - 2 || undefined} />
            </g>
          ))}
          {/* Started over: the old cairn tumbles off to both sides. */}
          {state.moved &&
            step === 0 &&
            stones(all).map(({ d, x, kind, mix }, i) => (
              <g key={`gone ${kind}`} transform={`translate(${x} ${rest[i]})`}>
                <path d={d} className="sp-cairn-next-gone" style={vars({ '--mix': `${mix}%`, '--i': all - 1 - i, '--side': i % 2 ? 1 : -1 })} />
              </g>
            ))}
        </svg>
        <span role="status" className="sp-sr">
          {state.moved ? status : ''}
        </span>
      </button>
    </>
  );
}
