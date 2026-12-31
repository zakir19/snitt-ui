'use client';

import { useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** A torn edge along the top and bottom of the slip. */
const TORN = `polygon(${[
  ...Array.from({ length: 25 }, (_, i) => `${(i / 24) * 100}% ${i % 2 ? 7 : 0}%`),
  ...Array.from({ length: 25 }, (_, i) => `${100 - (i / 24) * 100}% ${i % 2 ? 93 : 100}%`),
].join()})`;

const css = `
.sp-carbon-copy{display:flex;align-items:stretch;gap:8px;width:min(100%,300px)}
.sp-carbon-copy-field{position:relative;z-index:1;flex:1;min-width:0;height:60px;perspective:420px}
.sp-carbon-copy-under,.sp-carbon-copy-leaf,.sp-carbon-copy-slip{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 14px;border-radius:10px;overflow:hidden;white-space:nowrap}
.sp-carbon-copy-under,.sp-carbon-copy-slip{background:var(--sp-tone-soft);color:var(--sp-tone-ink)}
.sp-carbon-copy-under{border:1.5px dashed var(--sp-tone)}
.sp-carbon-copy-under b,.sp-carbon-copy-slip b{text-shadow:.8px .6px 0 color-mix(in oklab,var(--sp-tone-ink) 45%,transparent)}
.sp-carbon-copy-field small{font-size:12px;line-height:16px;color:var(--sp-quiet)}
.sp-carbon-copy-under small,.sp-carbon-copy-slip small{color:inherit}
.sp-carbon-copy-field b{overflow:hidden;text-overflow:ellipsis;font:700 18px/24px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.sp-carbon-copy-leaf{background:var(--sp-card);box-shadow:inset 0 0 0 1.5px var(--sp-edge);transform-origin:50% 0;border:1px solid transparent}
.sp-carbon-copy-slip{opacity:0;z-index:2;pointer-events:none;clip-path:${TORN}}
.sp-carbon-copy button{display:grid;place-items:center;flex:none;width:76px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);border:1px solid transparent;font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-carbon-copy button:active{scale:.95}
.sp-carbon-copy-board{overflow:visible;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.sp-carbon-copy-tick{stroke-dasharray:1;stroke-dashoffset:1;transition:stroke-dashoffset 100ms}
.sp-carbon-copy[data-copied] .sp-carbon-copy-tick{stroke-dashoffset:0;transition:stroke-dashoffset 260ms var(--sp-out) 880ms}
.sp-carbon-copy[data-run] .sp-carbon-copy-leaf{animation:sp-carbon-copy-lift 1500ms both}
.sp-carbon-copy[data-run] .sp-carbon-copy-leaf>*{animation:sp-carbon-copy-blank 1500ms both}
.sp-carbon-copy[data-run] .sp-carbon-copy-slip{animation:sp-carbon-copy-tear 1000ms both}
.sp-carbon-copy[data-run] .sp-carbon-copy-board{animation:sp-carbon-copy-gulp var(--sp-loose) 900ms}
@keyframes sp-carbon-copy-lift{0%{transform:rotateX(0);animation-timing-function:cubic-bezier(.3,.7,.3,1)}18%,68%{transform:rotateX(112deg);background:var(--sp-soft);animation-timing-function:cubic-bezier(.6,0,.9,.6)}86%{transform:rotateX(0)}91%{transform:rotateX(14deg)}100%{transform:rotateX(0)}}
@keyframes sp-carbon-copy-blank{0%,9%{opacity:1}10%,81%{opacity:0}82%,100%{opacity:1}}
@keyframes sp-carbon-copy-tear{0%,17%{opacity:0;translate:0 0;rotate:0deg;scale:1}18%,32%{opacity:1;translate:0 0;rotate:0deg}40%{translate:-3px 3px;rotate:-3deg}48%{opacity:1;translate:6px -8px;rotate:2.500deg;scale:1;animation-timing-function:cubic-bezier(.5,0,.6,1)}72%{translate:calc(var(--way)*40px) -44px;rotate:7deg;scale:.75;animation-timing-function:cubic-bezier(.5,0,.8,.6)}92%{opacity:1}100%{opacity:0;translate:calc(var(--way)*var(--to)) 0;rotate:0deg;scale:.1}}
.sp-carbon-copy{--to:152px;--way:1}
[dir=rtl] .sp-carbon-copy{--way:-1}
@keyframes sp-carbon-copy-gulp{0%{scale:1}35%{scale:1.3}100%{scale:1}}
@media (prefers-reduced-motion:reduce){
.sp-carbon-copy button,.sp-carbon-copy-tick{transition:none}
.sp-carbon-copy[data-run] .sp-carbon-copy-leaf>*,.sp-carbon-copy[data-run] .sp-carbon-copy-slip,.sp-carbon-copy[data-run] .sp-carbon-copy-board{animation:none}
.sp-carbon-copy[data-run] .sp-carbon-copy-leaf{animation:sp-carbon-copy-fade 1500ms both}
.sp-carbon-copy[data-copied] .sp-carbon-copy-tick{transition:none}
}
@keyframes sp-carbon-copy-fade{0%,100%{opacity:1}15%,70%{opacity:0}}
@media (forced-colors:active){.sp-carbon-copy button,.sp-carbon-copy-leaf{border-color:ButtonText}}
`;

export interface CarbonCopyProps extends Omit<ComponentProps<'div'>, 'onCopy' | 'children'> {
  /** The text that goes to the clipboard. */
  value: string;
  /** What the field holds, shown above the text. */
  label: string;
  /** Text on the button. */
  action?: string;
  /** Text on the button afterwards. */
  done?: string;
  /** Called after the text has been copied. */
  onCopy?: (value: string) => void;
}

/**
 * A field with a carbon sheet under it. Copying lifts the top leaf, and the
 * blue impression beneath tears off and flies into the clipboard.
 */
export function CarbonCopy({ value, label, action = 'Copy', done = 'Copied', onCopy, className, ...props }: CarbonCopyProps) {
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);
  const words = (
    <>
      <small>{label}</small>
      <b>
        <bdi dir="ltr">{value}</bdi>
      </b>
    </>
  );

  return (
    <>
      <Style name="carbon-copy">{css}</Style>
      <div {...props} className={classes('sp sp-carbon-copy', className)} data-run={run || undefined} data-copied={copied || undefined}>
        {/* A new key for every copy, so the leaf lifts again. */}
        <div className="sp-carbon-copy-field" key={run}>
          <div className="sp-carbon-copy-under" aria-hidden="true">
            {words}
          </div>
          <div className="sp-carbon-copy-leaf">{words}</div>
          <div className="sp-carbon-copy-slip" aria-hidden="true">
            {words}
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            navigator.clipboard?.writeText(value).catch(() => {});
            setRun(run + 1);
            setCopied(true);
            onCopy?.(value);
          }}
          onBlur={() => setCopied(false)}
        >
          <span>
            <svg key={run} className="sp-carbon-copy-board" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" style={{ margin: '0 auto 2px' }}>
              <path d="M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 3h6v4H9Z" />
              <path className="sp-carbon-copy-tick" d="m8.500 14 2.500 2.500 4.500-5" pathLength={1} />
            </svg>
            {copied ? done : action}
          </span>
        </button>
        <span role="status" className="sp-sr">
          {copied ? done : ''}
        </span>
      </div>
    </>
  );
}
