'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, type Plot } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { flow } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a flow runs left to right, so its sides are sides
const css = `
.sp-dye-trace-read{min-height:42px;font-size:14px;line-height:1.45;text-wrap:balance;color:var(--sp-quiet)}
.sp-dye-trace-read b{color:var(--sp-ink)}
.sp-dye-trace-water{fill:var(--sp-soft);stroke:var(--sp-card);stroke-width:1}
.sp-dye-trace-node{fill:var(--sp-edge)}
.sp-dye-trace-dye{fill:var(--c);clip-path:inset(0 100% 0 0)}
.sp-dye-trace-dye[data-state=on]{clip-path:inset(0);transition:clip-path 520ms cubic-bezier(.45,.05,.4,1) calc(var(--stage)*430ms + var(--lag,0ms))}
.sp-dye-trace-dye[data-state=off]{clip-path:inset(0 0 0 100%);transition:clip-path 260ms ease-in calc(var(--stage)*140ms)}
.sp-dye-trace-plume{opacity:.38;--lag:0ms}
.sp-dye-trace-core{--lag:110ms}
.sp-dye-trace .sp-dye-trace-name{font-size:12px;font-weight:600;paint-order:stroke;stroke:var(--sp-paper);stroke-width:4px;stroke-linejoin:round}
.sp-dye-trace .sp-dye-trace-part{font-weight:800;opacity:0;transition:opacity 140ms}
.sp-dye-trace .sp-dye-trace-part[data-on]{opacity:1;transition-delay:calc(var(--stage)*430ms)}
.sp-dye-trace .sp-dye-trace-figure{font-size:12px;fill:var(--sp-quiet)}
.sp-dye-trace .sp-dye-trace-share{font-size:15px;font-weight:800;opacity:0;translate:-8px 0;transition:opacity 140ms,translate var(--sp-pop)}
.sp-dye-trace .sp-dye-trace-share[data-on]{opacity:1;translate:0;transition-delay:calc(var(--stage)*430ms)}
.sp-dye-trace .sp-dye-trace-figure[data-off]{opacity:0}
.sp-dye-trace-source{position:absolute;left:0;border-radius:8px;transition:background-color 140ms}
.sp-dye-trace-source[aria-pressed=true]{box-shadow:inset 0 0 0 1.500px var(--sp-edge)}
@media (prefers-reduced-motion:reduce){.sp-dye-trace-dye{transition:none!important;clip-path:none;opacity:0}.sp-dye-trace-dye[data-state=on]{opacity:1}.sp-dye-trace-plume{display:none}.sp-dye-trace .sp-dye-trace-share{transition:opacity 140ms;translate:0}}
@media (forced-colors:active){.sp-dye-trace-water{fill:Canvas;stroke:CanvasText}.sp-dye-trace-dye{fill:Highlight}.sp-dye-trace-node{fill:CanvasText}}
`;

export interface DyeTraceProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** One entry per route that was taken: a name for each of the three stages, and how many took it. */
  routes: readonly { path: readonly [string, string, string]; value: number }[];
  /** What is counted, such as “orders”. */
  unit: string;
  /** Height of the drawing in pixels. */
  height?: number;
}

const NODE = 7;
const GAP = 24;

/** Point at a source of a flow and dye runs downstream, filling just the share of each ribbon that came from there. */
export function DyeTrace({ label, routes, unit, className, height = 320, ...props }: DyeTraceProps) {
  const [{ on, was }, setTrace] = useState<{ on: number | null; was: number | null }>({ on: null, was: null });
  const [pinned, setPinned] = useState<number | null>(null);
  const names = [0, 1, 2].map((stage) => [...new Set(routes.map((route) => route.path[stage] ?? ''))]);
  const sources = names[0] ?? [];
  const sum = (test: (path: readonly string[]) => boolean): number => routes.reduce((all, route) => (test(route.path) ? all + route.value : all), 0);
  const total = sum(() => true) || 1;
  const show = (index: number | null): void => setTrace((now) => (now.on === index ? now : { on: index, was: now.on }));
  const share = (stage: number, name: string, source: number): number => sum((path) => path[stage] === name && path[0] === sources[source]) / (sum((path) => path[stage] === name) || 1);
  const percent = (value: number): string => `${Math.round(value * 100)}%`;
  const last = names[2]?.[0] ?? '';

  const layout = (plot: Plot) => {
    const xs = [plot.left, (plot.left + plot.right - NODE) / 2, plot.right - NODE];
    const scale = (plot.bottom - plot.top - GAP * (Math.max(...names.map((list) => list.length)) - 1)) / total;
    const nodes = names.map((list, stage) => {
      const used = list.reduce((all, name) => all + sum((path) => path[stage] === name) * scale, 0) + GAP * (list.length - 1);
      let y = plot.top + (plot.bottom - plot.top - used) / 2;
      return list.map((name) => {
        const size = sum((path) => path[stage] === name) * scale;
        const node = { name, x: xs[stage] ?? 0, y, size };
        y += size + GAP;
        return node;
      });
    });
    const ribbons = [0, 1].flatMap((stage) => {
      const out = new Map<string, number>();
      const into = new Map<string, number>();
      return (nodes[stage] ?? []).flatMap((from) =>
        (nodes[stage + 1] ?? []).flatMap((to) => {
          const value = sum((path) => path[stage] === from.name && path[stage + 1] === to.name);
          if (!value) return [];
          const start = from.y + (out.get(from.name) ?? 0);
          const end = to.y + (into.get(to.name) ?? 0);
          out.set(from.name, (out.get(from.name) ?? 0) + value * scale);
          into.set(to.name, (into.get(to.name) ?? 0) + value * scale);
          const mine = sources.map((source) => sum((path) => path[0] === source && path[stage] === from.name && path[stage + 1] === to.name) * scale);
          return [{ key: `${stage} ${from.name} ${to.name}`, stage, a: [from.x + NODE, start] as const, b: [to.x, end] as const, size: value * scale, mine }];
        }),
      );
    });
    return { nodes, ribbons };
  };

  return (
    <>
      <Style name="dye-trace">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-dye-trace', className)}
        height={height}
        margin={{ left: 74, right: 58, top: 24, bottom: 6 }}
        table={{ columns: ['From', 'Looked at', 'Ended', unit], rows: routes.map(({ path, value }) => [...path, formatNumber(value)]) }}
        before={() => (
          <p className="sp-dye-trace-read" role="status">
            {on === null ? (
              `Point at a source to trace its ${unit} downstream.`
            ) : (
              <>
                <b>{`${percent(share(2, last, on))} of “${last}”`}</b>
                {` came from ${sources[on]}, which sent ${percent(sum((path) => path[0] === sources[on]) / total)} of all ${unit}.`}
              </>
            )}
          </p>
        )}
        overlay={(plot) => {
          const { nodes } = layout(plot);
          return nodes[0]?.map((node, index) => (
            <button
              key={node.name}
              type="button"
              className="sp-dye-trace-source"
              aria-pressed={pinned === index}
              aria-label={`Trace ${node.name}`}
              style={{ top: node.y - 4, height: Math.max(34, node.size + 8), width: plot.left + NODE + 6 }}
              onPointerEnter={() => show(index)}
              onPointerLeave={() => show(pinned)}
              onFocus={() => show(index)}
              onBlur={() => show(pinned)}
              onClick={() => {
                setPinned(pinned === index ? null : index);
                show(index);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  setPinned(null);
                  show(null);
                }
              }}
            />
          ));
        }}
      >
        {(plot) => {
          const { nodes, ribbons } = layout(plot);
          return (
            <>
              {ribbons.map((ribbon) => (
                <path key={ribbon.key} className="sp-dye-trace-water" d={flow(ribbon.a, ribbon.b, ribbon.size)} />
              ))}
              {sources.map((source, index) => (
                <g key={source} style={vars({ '--c': `var(--sp-${index + 1})` })}>
                  {['sp-dye-trace-plume', 'sp-dye-trace-core'].map((layer) =>
                    ribbons.map((ribbon) =>
                      ribbon.mine[index] ? (
                        <path
                          key={layer + ribbon.key}
                          className={`sp-dye-trace-dye ${layer}`}
                          data-state={on === index ? 'on' : was === index ? 'off' : undefined}
                          style={vars({ '--stage': ribbon.stage })}
                          // Dye from each source keeps to its own lane, in the order of the sources.
                          d={flow(
                            [ribbon.a[0], ribbon.a[1] + ribbon.mine.slice(0, index).reduce((all, size) => all + size, 0)],
                            [ribbon.b[0], ribbon.b[1] + ribbon.mine.slice(0, index).reduce((all, size) => all + size, 0)],
                            ribbon.mine[index],
                          )}
                        />
                      ) : null,
                    ),
                  )}
                </g>
              ))}
              {nodes.map((column, stage) =>
                column.map((node, index) => {
                  const x = stage === 0 ? node.x - 8 : stage === 2 ? node.x + NODE + 8 : node.x + NODE / 2;
                  const y = stage === 1 ? node.y - 7 : node.y + node.size / 2 - 3;
                  const anchor = stage === 0 ? 'end' : stage === 1 ? 'middle' : 'start';
                  return (
                    <g key={node.name} textAnchor={anchor}>
                      <rect className="sp-dye-trace-node" x={node.x} y={node.y} width={NODE} height={node.size} rx={2} style={stage === 0 ? { fill: `var(--sp-${index + 1})` } : undefined} />
                      <text className="sp-dye-trace-name" x={x} y={y}>
                        {node.name}
                        {stage === 1 ? (
                          <tspan className="sp-dye-trace-part" dx={6} data-on={on !== null || undefined} style={vars({ '--stage': stage })}>
                            {percent(share(stage, node.name, on ?? was ?? 0))}
                          </tspan>
                        ) : null}
                      </text>
                      {stage === 1 ? null : (
                        <text className="sp-dye-trace-figure" x={x} y={y + 16} data-off={(on !== null && stage === 2) || undefined}>
                          {formatNumber(sum((path) => path[stage] === node.name))}
                        </text>
                      )}
                      {stage === 2 ? (
                        <text className="sp-dye-trace-share" data-on={on !== null || undefined} style={vars({ '--stage': stage })} x={x} y={y + 18}>
                          {percent(share(stage, node.name, on ?? was ?? 0))}
                        </text>
                      ) : null}
                    </g>
                  );
                }),
              )}
            </>
          );
        }}
      </Chart>
    </>
  );
}
