'use client';

import { useEffect, useRef, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-nail-row{display:grid;gap:10px;width:min(100%,400px)}
.sp-nail-row-plank{position:relative;height:138px}
.sp-nail-row svg{width:100%;height:100%;overflow:visible}
.sp-nail-row-wood{fill:light-dark(#d9b27c,#8a6840)}
.sp-nail-row-grain{fill:none;stroke:light-dark(#b98d53,#6d5030);stroke-width:1.2}
.sp-nail-row-nail{fill:light-dark(#6c7280,#b9bec8);translate:0 var(--sunk);transition:translate 360ms linear(0,0 25%,.3 30%,.3 71%,1 78%)}
.sp-nail-row-nail[data-bent]{rotate:38deg;transform-box:fill-box;transform-origin:50% 100%;transition:rotate 360ms linear(0,0 71%,1 82%),translate 360ms linear(0,0 25%,1 30%)}
.sp-nail-row-hammer{translate:var(--at) 0;transition:translate var(--sp-move)}
.sp-nail-row-swing{transform-box:view-box;transform-origin:84px 32px;rotate:27deg}
.sp-nail-row-steel{fill:var(--sp-ink)}
.sp-nail-row-shaft{fill:light-dark(#a9713a,#b98550)}
.sp-nail-row p{display:flex;justify-content:space-between;gap:12px;font-size:15px;font-weight:550}
.sp-nail-row output{color:var(--sp-quiet);font-variant-numeric:tabular-nums;font-weight:450}
.sp-nail-row [data-bad]{color:var(--sp-bad-ink)}
@media (prefers-reduced-motion:reduce){.sp-nail-row-nail,.sp-nail-row-hammer{transition:none}}
`;

export type NailState = 'done' | 'failed' | 'open';

export interface NailRowProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The tasks in order, each with a name and how it went. */
  tasks: readonly { name: string; state: NailState }[];
  /** What it says when every nail is in. */
  finished?: string;
  /** What it says after a task that failed. `{name}` is filled in. */
  failed?: string;
}

/** Every task is a proud nail. A hammer goes down the row and drives each one flush with two knocks as its task is done. One that failed is left bent. */
export function NailRow({ tasks, finished = 'All done', failed = '{name} went wrong', className, ...props }: NailRowProps) {
  const swing = useRef<SVGGElement>(null);
  const over = tasks.filter(({ state }) => state !== 'open').length;
  const before = useRef(over);
  const gap = 300 / tasks.length;
  const at = Math.min(over, tasks.length - 1);
  const last = tasks[over - 1];
  const bad = tasks.find(({ state }) => state === 'failed');
  useEffect(() => {
    if (over > before.current) {
      // Two knocks, the first one lighter. The nail goes when the second one lands.
      animate(swing.current, { rotate: ['27deg', '-1deg', '14deg', '-14deg', '27deg'], offset: [0, 0.2, 0.42, 0.6, 1], easing: ['cubic-bezier(.5,0,1,.6)', 'ease-out', 'cubic-bezier(.5,0,1,.6)', 'ease-out'] }, { duration: 460, easing: 'linear' });
    }
    before.current = over;
  }, [over]);
  const word = over === tasks.length ? (bad ? failed.replace('{name}', bad.name) : finished) : tasks[at]!.name;
  return (
    <>
      <Style name="nail-row">{css}</Style>
      <div {...props} className={classes('sp sp-nail-row', className)}>
        <div className="sp-nail-row-plank">
          <svg viewBox="0 -34 320 138" aria-hidden="true" preserveAspectRatio="xMidYMax meet">
            {tasks.map(({ name, state }, index) => (
              <path
                key={name}
                className="sp-nail-row-nail"
                data-bent={state === 'failed' || undefined}
                style={vars({ '--sunk': state === 'done' ? '20px' : state === 'failed' ? '7px' : '0px' })}
                d={`M${(10 + gap * (index + 0.5) - 6).toFixed(1)} 50h12v3.5h-4v24h-4v-24h-4z`}
              />
            ))}
            <rect className="sp-nail-row-wood" y="73" width="320" height="31" rx="3" />
            <path className="sp-nail-row-grain" d="M8 82c60 4 120-4 180 0s90 3 124 0M8 92c50-3 90 4 150 1s110-3 154 1" />
            {/* The hammer comes down on the nail of the task that has just ended. */}
            <g className="sp-nail-row-hammer" style={vars({ '--at': `${(10 + gap * (Math.max(0, over === tasks.length || last?.state === 'done' ? over - 1 : at) + 0.5) - 12).toFixed(1)}px` })}>
              <g ref={swing} className="sp-nail-row-swing">
                <path className="sp-nail-row-shaft" d="M16 27h70a4 4 0 0 1 0 9H16z" />
                <path className="sp-nail-row-steel" d="M4 14h16v36H4a2 2 0 0 1-2-2V16a2 2 0 0 1 2-2z" />
              </g>
            </g>
          </svg>
        </div>
        <p role="status">
          <span data-bad={bad && over === tasks.length ? '' : undefined}>{word}</span>
          <output>
            {over} / {tasks.length}
          </output>
        </p>
      </div>
    </>
  );
}
