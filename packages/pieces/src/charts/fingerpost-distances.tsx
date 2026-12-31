'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const ROW = 48;
const TOP = 26;
const FOOT = 40;

// lint-ok: physical - a map has a west and an east, not a start and an end
// A board is painted as a picture because it is cut to length by a clip path. Tools that
// measure contrast do not see that, and would take the words past its point to lie on it.
const css = `
.sp-fingerpost-distances-towns{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin-bottom:10px}
.sp-fingerpost-distances-town{min-height:36px;padding:0 12px;border-radius:9px;box-shadow:inset 0 0 0 1.500px var(--sp-edge);font-size:13px;font-weight:600;transition:background-color 140ms,color 140ms,box-shadow 140ms,scale var(--sp-press)}
.sp-fingerpost-distances-town:active{scale:.95}
.sp-fingerpost-distances-town[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper);box-shadow:none}
.sp-fingerpost-distances-mark{stroke:var(--sp-line);stroke-width:1;stroke-dasharray:2 4}
.sp-fingerpost-distances-ground{stroke:var(--sp-edge);stroke-width:1.500}
.sp-fingerpost-distances .sp-fingerpost-distances-scale{font-size:12px;fill:var(--sp-quiet)}
.sp-fingerpost-distances-stage{position:absolute;inset:0;perspective:700px;pointer-events:none}
.sp-fingerpost-distances-row{position:absolute;top:${TOP}px;left:50%;width:50%;height:40px;transform-style:preserve-3d;transition:translate var(--sp-move) var(--d)}
.sp-fingerpost-distances-arm{position:absolute;inset:0;transform-origin:0 50%;transform-style:preserve-3d;rotate:y 0deg;transition:rotate 820ms cubic-bezier(.5,0,.2,1.22) var(--d)}
.sp-fingerpost-distances-arm[data-west]{rotate:y 180deg}
.sp-fingerpost-distances-face{position:absolute;inset:0;backface-visibility:hidden}
.sp-fingerpost-distances-face[data-away]{visibility:hidden;transition:visibility 0s calc(820ms + var(--d))}
.sp-fingerpost-distances-face[data-back]{rotate:y 180deg}
.sp-fingerpost-distances-board{position:absolute;inset:0;background:linear-gradient(var(--sp-tone) 0 0);clip-path:polygon(0 0,calc(var(--l) - 14px) 0,var(--l) 50%,calc(var(--l) - 14px) 100%,0 100%);transition:clip-path var(--sp-move) var(--d)}
.sp-fingerpost-distances-face[data-back] .sp-fingerpost-distances-board{clip-path:polygon(100% 0,calc(100% - var(--l) + 14px) 0,calc(100% - var(--l)) 50%,calc(100% - var(--l) + 14px) 100%,100% 100%)}
.sp-fingerpost-distances-words{position:absolute;top:0;left:0;display:flex;flex-direction:column;justify-content:center;height:40px;white-space:nowrap;line-height:1.25;color:var(--sp-on-tone);translate:13px 0;transition:translate var(--sp-move) var(--d),left var(--sp-move) var(--d),color 160ms var(--d)}
.sp-fingerpost-distances-words b{font-size:13px;font-weight:700}
.sp-fingerpost-distances-words span{font-size:12px;font-variant-numeric:tabular-nums}
.sp-fingerpost-distances-words[data-small]{letter-spacing:-.03em}
.sp-fingerpost-distances-words[data-small] b{font-size:12px}
.sp-fingerpost-distances-words[data-off]{color:var(--sp-ink);translate:calc(var(--l) + 8px) 0}
.sp-fingerpost-distances-face[data-back] .sp-fingerpost-distances-words{left:100%;text-align:right;translate:calc(-100% - 13px) 0}
.sp-fingerpost-distances-face[data-back] .sp-fingerpost-distances-words[data-off]{translate:calc(-100% - var(--l) - 8px) 0}
.sp-fingerpost-distances-post{position:absolute;top:8px;bottom:${FOOT - 2}px;left:calc(50% - 5px);width:10px;border-radius:3px;background:var(--sp-ink)}
.sp-fingerpost-distances-post::before{content:'';position:absolute;left:-3px;top:-6px;width:16px;height:16px;border-radius:50%;background:var(--sp-ink)}
@media (prefers-reduced-motion:reduce){.sp-fingerpost-distances :is(.sp-fingerpost-distances-row,.sp-fingerpost-distances-arm,.sp-fingerpost-distances-board,.sp-fingerpost-distances-words,.sp-fingerpost-distances-town){transition:none}}
@media (forced-colors:active){.sp-fingerpost-distances-board,.sp-fingerpost-distances-post,.sp-fingerpost-distances-post::before{forced-color-adjust:none;background:CanvasText}.sp-fingerpost-distances-words{color:Canvas;forced-color-adjust:none}.sp-fingerpost-distances-words[data-off]{color:CanvasText}}
`;

export interface FingerpostDistancesProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** The places the signpost can stand. */
  towns: readonly { name: string; lat: number; lon: number }[];
  /** The places the boards point to. */
  places: readonly { name: string; lat: number; lon: number }[];
}

type Spot = { lat: number; lon: number };

const POINTS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

/** Straight line distance in kilometres and compass bearing in degrees. */
function way(from: Spot, to: Spot): { km: number; bearing: number } {
  const rad = Math.PI / 180;
  const [a, b, turn] = [from.lat * rad, to.lat * rad, (to.lon - from.lon) * rad];
  const km = 6371 * Math.acos(Math.min(1, Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(turn)));
  const bearing = Math.atan2(Math.sin(turn) * Math.cos(b), Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(turn)) / rad;
  return { km: Math.round(km), bearing: (bearing + 360) % 360 };
}

/** A signpost whose boards are as long as the way is far. Stand it in another town and they swing round the post, change places and find their new lengths. */
export function FingerpostDistances({ label, towns, places, className, ...props }: FingerpostDistancesProps) {
  const [town, setTown] = useState(0);
  const farthest = Math.max(1, ...towns.flatMap((from) => places.map((to) => way(from, to).km)));
  const signs = places.map((place) => {
    const { km, bearing } = way(towns[town]!, place);
    return { name: place.name, km, west: bearing >= 180, to: POINTS[Math.round(bearing / 45) % 8]! };
  });
  // The nearest hangs on top.
  const order = signs.map((_, index) => index).sort((a, b) => signs[a]!.km - signs[b]!.km);
  const lengthAt = (plot: Plot, km: number): number => (km / farthest) * (plot.width / 2 - 2);
  const spot = (plot: Plot, row: number): [number, number] => {
    const sign = signs[order[row]!]!;
    return [plot.width / 2 + (sign.west ? -1 : 1) * lengthAt(plot, sign.km), TOP + row * ROW + 20];
  };

  return (
    <>
      <Style name="fingerpost-distances">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-fingerpost-distances', className)}
        height={TOP + places.length * ROW + FOOT}
        margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
        table={{ columns: ['From', 'To', 'Kilometres', 'Bearing'], rows: towns.flatMap((from) => places.map((to) => [from.name, to.name, way(from, to).km, `${Math.round(way(from, to).bearing)}°`])) }}
        before={() => (
          <div className="sp-fingerpost-distances-towns" role="group" aria-label="Where you are">
            {towns.map(({ name }, index) => (
              <button key={name} type="button" className="sp-fingerpost-distances-town" aria-pressed={town === index} onClick={() => setTown(index)}>
                {name}
              </button>
            ))}
          </div>
        )}
        explore={(plot) => ({
          count: signs.length,
          at: (row) => spot(plot, row),
          find: (_, y) => Math.max(0, Math.min(signs.length - 1, Math.floor((y - TOP) / ROW))),
          text: (row) => {
            const sign = signs[order[row]!]!;
            return `${sign.name}: ${formatNumber(sign.km)} km ${sign.to} of ${towns[town]?.name}`;
          },
        })}
        overlay={(plot) => (
          <div className="sp-fingerpost-distances-stage" aria-hidden="true">
            {signs.map(({ name, km, west, to }, index) => {
              const length = lengthAt(plot, km);
              // A name that does not fit on its board stands just past the point, unless there is even less room.
              const small = plot.width < 360;
              const needs = Math.max(name.length * (small ? 6.5 : 7.6), small ? 56 : 62);
              const off = length < needs + 30 && plot.width / 2 - length - 8 > Math.min(needs, length - 24);
              const row = order.indexOf(index);
              return (
                <div key={name} className="sp-fingerpost-distances-row" style={{ translate: `0 ${row * ROW}px`, ...vars({ '--d': `${row * 70}ms`, '--l': `${length.toFixed(2)}px` }) }}>
                  <div className="sp-fingerpost-distances-arm" data-west={west || undefined}>
                    {[false, true].map((back) => (
                      <div key={String(back)} className="sp-fingerpost-distances-face" data-back={back || undefined} data-away={back !== west || undefined}>
                        <span className="sp-fingerpost-distances-board" />
                        <span className="sp-fingerpost-distances-words" data-off={off || undefined} data-small={small || undefined}>
                          <b>{name}</b>
                          <span>{`${formatNumber(km)} km ${to}`}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
            <span className="sp-fingerpost-distances-post" />
          </div>
        )}
      >
        {(plot) => {
          const ground = plot.height - FOOT + 2;
          const middle = plot.width / 2;
          const step = farthest > 160 ? 100 : 50;
          return (
            <>
              {/* The same distances to both sides, so any two boards can be compared. */}
              {Array.from({ length: Math.floor(farthest / step) }, (_, index) => (index + 1) * step).map((km) =>
                [-1, 1].map((side) => {
                  const x = Number((middle + side * lengthAt(plot, km)).toFixed(2));
                  return (
                    <g key={`${km} ${side}`}>
                      <line className="sp-fingerpost-distances-mark" x1={x} x2={x} y1={TOP - 8} y2={ground} />
                      <text className="sp-fingerpost-distances-scale" x={x} y={ground + 17} textAnchor="middle">
                        {km}
                      </text>
                    </g>
                  );
                }),
              )}
              <line className="sp-fingerpost-distances-ground" x1={0} x2={plot.width} y1={ground} y2={ground} />
              <text className="sp-fingerpost-distances-scale" x={middle} y={ground + 17} textAnchor="middle">
                0 km
              </text>
              <text className="sp-fingerpost-distances-scale" x={0} y={ground + 34}>
                West
              </text>
              <text className="sp-fingerpost-distances-scale" x={plot.width} y={ground + 34} textAnchor="end">
                East
              </text>
            </>
          );
        }}
      </Chart>
    </>
  );
}
