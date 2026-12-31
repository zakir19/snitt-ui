'use client';

import { useEffect, useState } from 'react';
import { Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - the belt runs one way in a drawing that is always left to right
const css = `
.sp-jar-belt-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:6px}
.sp-jar-belt-say{font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-jar-belt-say b{display:block;font-size:24px;line-height:1.2;color:var(--sp-ink)}
.sp-jar-belt .sp-jar-belt-button{flex:none;min-width:92px;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-size:14px;font-weight:600;transition:scale var(--sp-press)}
.sp-jar-belt-button:active{scale:.95}
.sp-jar-belt-jar{transition:translate 640ms cubic-bezier(.6,0,.3,1)}
.sp-jar-belt-glass{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round}
.sp-jar-belt-rim{fill:var(--sp-ink)}
.sp-jar-belt-shine{stroke:var(--sp-line);stroke-width:4;stroke-linecap:round}
.sp-jar-belt-bean{fill:var(--sp-1)}
.sp-jar-belt-jar[data-fresh]{animation:sp-jar-belt-enter 640ms cubic-bezier(.6,0,.3,1) backwards}
.sp-jar-belt-jar[data-fresh] .sp-jar-belt-bean{animation:sp-jar-belt-drop 340ms cubic-bezier(.55,0,1,.6) calc(560ms + var(--i)*48ms) backwards}
.sp-jar-belt-jar[data-fresh] .sp-jar-belt-count{animation:sp-jar-belt-show 200ms calc(900ms + var(--n)*48ms) backwards}
.sp-jar-belt .sp-jar-belt-count{font-size:15px;font-weight:700}
.sp-jar-belt-funnel{fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:2.5;stroke-linejoin:round}
.sp-jar-belt-wait{animation:sp-jar-belt-drop 300ms cubic-bezier(.55,0,1,.6) calc(var(--i)*30ms) backwards}
.sp-jar-belt .sp-jar-belt-queue{font-size:14px;font-weight:700}
.sp-jar-belt-band{fill:var(--sp-ink)}
.sp-jar-belt-tread{stroke:var(--sp-paper);stroke-width:4;stroke-dasharray:3 15;transition:stroke-dashoffset 640ms cubic-bezier(.6,0,.3,1)}
.sp-jar-belt-wheel{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2.5;transform-box:fill-box;transform-origin:center;transition:rotate 640ms cubic-bezier(.6,0,.3,1)}
.sp-jar-belt-spoke{stroke:var(--sp-ink);stroke-width:2}
@keyframes sp-jar-belt-enter{from{opacity:0;translate:var(--from)}}
@keyframes sp-jar-belt-drop{from{translate:0 var(--up,-40px);opacity:0}12%{opacity:1}}
@keyframes sp-jar-belt-show{from{opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-jar-belt-jar,.sp-jar-belt-tread,.sp-jar-belt-wheel,.sp-jar-belt-button{transition:none}.sp-jar-belt-jar[data-fresh],.sp-jar-belt-jar[data-fresh] :is(.sp-jar-belt-bean,.sp-jar-belt-count),.sp-jar-belt-wait{animation:none}}
@media (forced-colors:active){.sp-jar-belt-bean,.sp-jar-belt-band,.sp-jar-belt-rim{fill:CanvasText}}
`;

export interface JarBeltProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** One entry per minute, oldest first. Add new ones at the end. `at` is a short time, unique in the list. */
  data: readonly { at: string; count: number }[];
  /** What is counted. */
  unit: string;
}

const STEP = 68;
const WIDE = 52;

/** Each minute’s count drops into a jar that rides off along a belt. Pause holds the belt, and new ones wait in the funnel above. */
export function JarBelt({ data, unit, label, height = 250, className, ...props }: JarBeltProps) {
  // The newest minute on the belt, by name, so that old minutes can be trimmed from the data.
  const [belt, setBelt] = useState(() => ({ at: data.at(-1)?.at, moves: 0 }));
  const [paused, setPaused] = useState(false);
  const [initial] = useState(() => new Set(data.map(({ at }) => at)));
  const found = data.findIndex(({ at }) => at === belt.at);
  const shown = found < 0 ? data.length : found + 1;
  const behind = data.length - shown;
  const following = data[shown]?.at;

  // Jars that piled up go out one at a time, so each is seen to be filled.
  useEffect(() => {
    if (paused || behind <= 0) return;
    const timer = setTimeout(() => setBelt((old) => ({ at: following, moves: old.moves + 1 })), behind > 1 ? 700 : 0);
    return () => clearTimeout(timer);
  }, [paused, behind, following]);

  const waiting = data.slice(shown).reduce((sum, { count }) => sum + count, 0);
  const newest = data[shown - 1];
  const most = Math.max(16, ...data.map(({ count }) => count));
  const reach = (plot: Plot): number => Math.ceil((plot.right - plot.left) / STEP) + 1;
  const spot = (plot: Plot, index: number): number => plot.left + 34 + (shown - 1 - index) * STEP;

  return (
    <>
      <Style name="jar-belt">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-jar-belt', className)}
        height={height}
        margin={{ left: 0, right: 0, top: 6, bottom: 44 }}
        table={{ columns: ['Minute', unit], rows: data.slice(Math.max(0, shown - 10), shown).map(({ at, count }) => [at, formatNumber(count)]) }}
        before={() => (
          <div className="sp-jar-belt-head">
            <p className="sp-jar-belt-say">
              <b>{`${formatNumber(newest?.count ?? 0)} ${unit}`}</b>
              {paused ? `Held at ${newest?.at}. ${formatNumber(waiting)} waiting.` : `in the minute to ${newest?.at}`}
            </p>
            <button type="button" className="sp-jar-belt-button" aria-pressed={paused} onClick={() => setPaused(!paused)}>
              {paused ? 'Resume' : 'Pause'}
            </button>
          </div>
        )}
        explore={(plot) => {
          const count = Math.min(shown, Math.floor((plot.right - plot.left) / STEP));
          return {
            count,
            at: (i) => [spot(plot, shown - 1 - i), plot.bottom - 90],
            text: (i) => `${data[shown - 1 - i]?.at}: ${formatNumber(data[shown - 1 - i]?.count ?? 0)} ${unit}`,
          };
        }}
      >
        {(plot) => {
          const floor = plot.bottom;
          const mouth = plot.left + 34;
          const tall = Math.min(100, floor - plot.top - 84);
          const size = Math.min(15, (tall - 6) / Math.ceil(most / 3));
          // Where the spout ends, seen from the floor: everything falls out of there.
          const spout = plot.top + 46 - floor;
          return (
            <>
              {/* Jars come on and go off at the ends of the belt, never past them. */}
              <svg x={plot.left} y={0} width={plot.right - plot.left} height={plot.height} viewBox={`${plot.left} 0 ${plot.right - plot.left} ${plot.height}`} overflow="hidden">
              {data.slice(Math.max(0, shown - reach(plot)), shown).map(({ at, count }, i, list) => {
                const index = shown - list.length + i;
                return (
                  <g key={at} className="sp-jar-belt-jar" data-fresh={!initial.has(at) || undefined} style={{ translate: `${spot(plot, index)}px ${floor}px`, ...vars({ '--from': `${mouth - STEP}px ${floor}px` }), ['--n' as string]: count }}>
                    <path className="sp-jar-belt-glass" d={`M${-WIDE / 2 + 7} ${-tall - 9}h${WIDE - 14}v5q7 2 7 10V-7q0 7 -7 7H${-WIDE / 2 + 7}q-7 0 -7 -7V${-tall + 6}q0 -8 7 -10Z`} />
                    <rect className="sp-jar-belt-rim" x={-WIDE / 2 + 4} y={-tall - 12} width={WIDE - 8} height={5} rx={2} />
                    <path className="sp-jar-belt-shine" d={`M${-WIDE / 2 + 6} ${-tall + 10}V${-tall + 34}`} />
                    {Array.from({ length: count }, (_, bean) => (
                      <rect key={bean} className="sp-jar-belt-bean" style={vars({ '--i': bean, '--up': `${spout + 4 + Math.floor(bean / 3) * size}px` })} x={((bean % 3) - 1.5) * (size + 0.5) + 1} y={-4 - (Math.floor(bean / 3) + 1) * size + 1} width={size - 2} height={size - 2} rx={3} />
                    ))}
                    <text className="sp-jar-belt-count" y={-tall - 18} textAnchor="middle">
                      {formatNumber(count)}
                    </text>
                  </g>
                );
              })}
              </svg>
              <g>
                <path className="sp-jar-belt-funnel" d={`M${mouth - 32} ${plot.top + 2}h64l-22 34v10h-20v-10Z`} />
                {Array.from({ length: Math.min(18, waiting) }, (_, i) => (
                  <rect key={i} className="sp-jar-belt-bean sp-jar-belt-wait" style={vars({ '--i': i % 6 })} x={mouth - 24 + (i % 6) * 8} y={plot.top + 20 - Math.floor(i / 6) * 7} width={7} height={6} rx={2} />
                ))}
                {waiting > 0 && (
                  <text className="sp-jar-belt-queue" x={mouth + 40} y={plot.top + 22}>{`${formatNumber(waiting)} waiting`}</text>
                )}
              </g>
              <rect className="sp-jar-belt-band" x={plot.left} y={floor + 2} width={plot.right - plot.left} height={10} rx={5} />
              <line className="sp-jar-belt-tread" x1={plot.left + 6} x2={plot.right - 6} y1={floor + 7} y2={floor + 7} style={{ strokeDashoffset: -belt.moves * STEP }} />
              {Array.from({ length: Math.floor((plot.right - plot.left) / STEP) + 1 }, (_, i) => (
                <g key={i}>
                  <circle className="sp-jar-belt-wheel" cx={plot.left + 12 + i * STEP} cy={floor + 24} r={10} />
                  <g style={{ translate: `${plot.left + 12 + i * STEP}px ${floor + 24}px`, rotate: `${belt.moves * 137}deg`, transition: 'rotate 640ms cubic-bezier(.6,0,.3,1)' }}>
                    <path className="sp-jar-belt-spoke" d="M-7 0H7M0 -7V7" />
                  </g>
                </g>
              ))}
            </>
          );
        }}
      </Chart>
    </>
  );
}
