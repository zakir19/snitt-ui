'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { band, formatNumber, linear, nice } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-crossbar-targets-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:8px}
.sp-crossbar-targets-head p{font-size:14px;line-height:1.4;text-wrap:balance}
.sp-crossbar-targets-again{flex:none;min-height:36px;padding:0 14px;border-radius:9px;background:var(--sp-soft);font-size:13px;font-weight:600;transition:scale var(--sp-press)}
.sp-crossbar-targets-again:active{scale:.96}
.sp-crossbar-targets .sp-crossbar-targets-name{font-size:12px;font-weight:600}
.sp-crossbar-targets .sp-crossbar-targets-value{font-size:12px;fill:var(--sp-quiet)}
.sp-crossbar-targets .sp-crossbar-targets-over{font-size:13px;font-weight:800;fill:var(--sp-good-ink)}
.sp-crossbar-targets .sp-crossbar-targets-short{font-size:13px;font-weight:800;fill:var(--sp-bad-ink)}
.sp-crossbar-targets-ground{stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-crossbar-targets-post{stroke:var(--sp-edge);stroke-width:2;stroke-linecap:round}
.sp-crossbar-targets-peg{fill:var(--sp-ink)}
.sp-crossbar-targets-column{fill:var(--sp-1);transform-box:fill-box;transform-origin:50% 100%;animation:sp-crossbar-targets-leap 900ms var(--wait) both}
.sp-crossbar-targets-column[data-short]{animation-name:sp-crossbar-targets-miss}
.sp-crossbar-targets-pole{stroke:var(--sp-ink);stroke-width:6;stroke-linecap:round}
.sp-crossbar-targets-stripe{stroke:var(--sp-card);stroke-width:6;stroke-dasharray:8 8;stroke-dashoffset:4}
.sp-crossbar-targets-bar{transform-box:view-box;animation:sp-crossbar-targets-shiver 700ms calc(var(--wait) + 360ms) both}
.sp-crossbar-targets-bar[data-short]{rotate:var(--tilt);animation-name:sp-crossbar-targets-knock;animation-duration:900ms;animation-delay:calc(var(--wait) + 300ms)}
.sp-crossbar-targets-said{animation:sp-crossbar-targets-said 260ms calc(var(--wait) + 720ms) both}
@keyframes sp-crossbar-targets-leap{0%{scale:1 0}18%{scale:1.14 .12;animation-timing-function:cubic-bezier(.15,.7,.3,1)}52%{scale:.9 1.1;animation-timing-function:cubic-bezier(.6,0,.6,1)}72%{scale:1.04 .97}86%{scale:.99 1.012}}
@keyframes sp-crossbar-targets-miss{0%{scale:1 0}16%{scale:1.14 .12;animation-timing-function:cubic-bezier(.15,.7,.3,1)}46%{scale:.92 var(--reach);animation-timing-function:cubic-bezier(.6,0,1,.6)}74%{scale:1.08 .93}86%{scale:.98 1.02}}
@keyframes sp-crossbar-targets-knock{0%{rotate:0deg}14%{rotate:-7deg;translate:0 -5px;animation-timing-function:cubic-bezier(.5,0,1,1)}46%{rotate:var(--tilt);translate:0 0;animation-timing-function:cubic-bezier(0,0,.5,1)}62%{rotate:calc(var(--tilt)*.68);animation-timing-function:cubic-bezier(.5,0,1,1)}78%{rotate:var(--tilt);animation-timing-function:cubic-bezier(0,0,.5,1)}88%{rotate:calc(var(--tilt)*.9)}100%{rotate:var(--tilt)}}
@keyframes sp-crossbar-targets-shiver{0%,100%{translate:0 0}12%{translate:0 -3px}28%{translate:0 2px}46%{translate:0 -1px}66%{translate:0 .6px}}
@keyframes sp-crossbar-targets-said{from{opacity:0;translate:0 6px}}
@media (prefers-reduced-motion:reduce){.sp-crossbar-targets-column,.sp-crossbar-targets-bar{animation:none!important}.sp-crossbar-targets-said{animation:none}.sp-crossbar-targets-again{display:none}}
@media (forced-colors:active){.sp-crossbar-targets-column{fill:CanvasText}.sp-crossbar-targets-pole{stroke:Highlight}}
`;

export interface CrossbarTargetsProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** One column per team, with what it reached and what it aimed for. */
  data: readonly { name: string; value: number; target: number }[];
  /** What the numbers count, such as “repairs”. */
  unit: string;
  /** Height of the drawing in pixels. */
  height?: number;
}

/** Each column jumps at a crossbar set to its target. Those that clear it arch over, those that fall short bring one end down to rest on them. */
export function CrossbarTargets({ label, data, unit, className, height = 300, ...props }: CrossbarTargetsProps) {
  const [jump, setJump] = useState(0);
  const made = data.filter(({ value, target }) => value >= target).length;
  const top = nice([0, Math.max(1, ...data.flatMap(({ value, target }) => [value, target]))], { count: 4, zero: true })[1];
  const layout = (plot: Plot) => ({ x: band(data.length, [plot.left, plot.right], 0.34), y: linear([0, top], [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="crossbar-targets">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-crossbar-targets', className)}
        height={height}
        margin={{ left: 2, right: 2, top: 34, bottom: 62 }}
        table={{ columns: ['Team', unit, 'Target'], rows: data.map(({ name, value, target }) => [name, formatNumber(value), formatNumber(target)]) }}
        before={() => (
          <div className="sp-crossbar-targets-head">
            <p>{`${made} of ${data.length} cleared the bar`}</p>
            <button type="button" className="sp-crossbar-targets-again" onClick={() => setJump(jump + 1)}>
              Jump again
            </button>
          </div>
        )}
        explore={(plot) => {
          const { x, y } = layout(plot);
          return {
            count: data.length,
            at: (index) => [x(index) + x.size / 2, y(data[index]?.value ?? 0)],
            text: (index) => `${data[index]?.name}: ${formatNumber(data[index]?.value ?? 0)} ${unit}, target ${formatNumber(data[index]?.target ?? 0)}`,
          };
        }}
      >
        {(plot) => {
          const { x, y } = layout(plot);
          return (
            <g key={jump}>
              <line className="sp-crossbar-targets-ground" x1={plot.left} x2={plot.right} y1={plot.bottom + 1} y2={plot.bottom + 1} />
              {data.map(({ name, value, target }, index) => {
                const left = x(index);
                const right = left + x.size;
                const short = value < target;
                const peak = y(value);
                const level = y(target);
                const out = Math.min(9, x.step * 0.11);
                // A column that made it is rounded right over the top, one that did not is squared off.
                const round = short ? 3 : Math.min(x.size / 2, plot.bottom - peak);
                // One end stays on its peg. The other falls until the bar rests on the far corner of the column, so the slant is the shortfall.
                const tilt = Math.min(64, (Math.atan2(Math.max(0, peak - level - 3), x.size + out) * 180) / Math.PI);
                return (
                  <g key={name} style={vars({ '--wait': `${index * 150}ms` })}>
                    <line className="sp-crossbar-targets-post" x1={left - out} x2={left - out} y1={level - 10} y2={plot.bottom} />
                    <line className="sp-crossbar-targets-post" x1={right + out} x2={right + out} y1={level - 10} y2={plot.bottom} />
                    <path
                      className="sp-crossbar-targets-column"
                      data-short={short || undefined}
                      style={vars({ '--reach': (((plot.bottom - level) / Math.max(1, plot.bottom - peak)) * 1.02).toFixed(3) })}
                      d={`M${left.toFixed(2)} ${plot.bottom}V${(peak + round).toFixed(2)}Q${left.toFixed(2)} ${peak.toFixed(2)} ${(left + round).toFixed(2)} ${peak.toFixed(2)}H${(right - round).toFixed(2)}Q${right.toFixed(2)} ${peak.toFixed(2)} ${right.toFixed(2)} ${(peak + round).toFixed(2)}V${plot.bottom}Z`}
                    />
                    <g
                      className="sp-crossbar-targets-bar"
                      data-short={short || undefined}
                      style={{ transformOrigin: `${(left - out).toFixed(2)}px ${level.toFixed(2)}px`, ...vars({ '--tilt': `${tilt.toFixed(2)}deg` }) }}
                    >
                      <line className="sp-crossbar-targets-pole" x1={left - out} x2={right + out} y1={level} y2={level} />
                      <line className="sp-crossbar-targets-stripe" x1={left - out} x2={right + out} y1={level} y2={level} />
                    </g>
                    <circle className="sp-crossbar-targets-peg" cx={left - out} cy={level} r={3.500} />
                    <g textAnchor="middle">
                      <text className="sp-crossbar-targets-name" x={left + x.size / 2} y={plot.bottom + 19}>
                        {name}
                      </text>
                      <text className="sp-crossbar-targets-value" x={left + x.size / 2} y={plot.bottom + 36}>
                        {`${formatNumber(value)} of ${formatNumber(target)}`}
                      </text>
                      <text className={`sp-crossbar-targets-said ${short ? 'sp-crossbar-targets-short' : 'sp-crossbar-targets-over'}`} x={left + x.size / 2} y={plot.bottom + 55}>
                        {short ? `${formatNumber(target - value)} short` : `${formatNumber(value - target)} over`}
                      </text>
                    </g>
                  </g>
                );
              })}
            </g>
          );
        }}
      </Chart>
    </>
  );
}
