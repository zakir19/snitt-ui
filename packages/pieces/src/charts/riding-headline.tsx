'use client';

import { useEffect, useRef, useState } from 'react';
import { Chart, useTween, type ChartProps, type Plot } from '../kit/chart.tsx';
import { formatNumber, nice } from '../kit/scale.ts';
import { letters } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-riding-headline-bar{display:flex;justify-content:center;direction:initial}
.sp-riding-headline-button{min-height:40px;padding:0 18px;border-radius:999px;border:1.5px solid var(--sp-edge);font-size:14px;font-weight:600;transition:scale var(--sp-press),background-color 160ms,color 160ms}
.sp-riding-headline-button:active{scale:.96}
.sp-riding-headline-button[aria-pressed=true]{background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-paper)}
.sp-riding-headline .sp-riding-headline-letter{font-weight:750;letter-spacing:0}
.sp-riding-headline-line{fill:none;stroke:var(--sp-1);stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-riding-headline-dot{fill:var(--sp-1);stroke:var(--sp-paper);stroke-width:2}
.sp-riding-headline-under{fill:var(--sp-1)}
@media (prefers-reduced-motion:reduce){.sp-riding-headline-button{transition:none}}
`;

export interface RidingHeadlineProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'before' | 'margin'> {
  /** The headline. It says in words what the numbers show. */
  children: string;
  /** One number per week, oldest first. */
  data: readonly { name: string; value: number }[];
  /** Written after a value, such as “%”. */
  unit: string;
  /** Text of the button that lifts the sentence into the line. */
  action?: string;
}

/** Roughly how wide a letter is, in ems. Close enough to set one line without measuring. */
const wide = (letter: string): number => (letter === ' ' ? 0.34 : /[il.,'’!|]/.test(letter) ? 0.28 : /[fjrtI1]/.test(letter) ? 0.38 : /[mwMW%]/.test(letter) ? 0.87 : /[A-Z]/.test(letter) ? 0.69 : 0.57);

/** A headline that is also its own line chart: its letters lie level until you ask, then climb to the height of the weeks they cover. */
export function RidingHeadline({ children, data, unit, action = 'Show the change', className, height = 230, ...props }: RidingHeadlineProps) {
  const [up, setUp] = useState(false);
  const [rise = 0] = useTween([up ? 1 : 0], { bounce: 0, duration: up ? 1000 : 600 });
  const marks = letters(children);
  const [measured, setMeasured] = useState<{ text: string; widths: number[] }>();
  const ruler = useRef<SVGTextElement>(null);
  // The browser knows how wide each letter really is. The server has to guess, which is close enough for a level line.
  useEffect(() => {
    const pen = document.createElement('canvas').getContext('2d');
    if (!pen || !ruler.current) return;
    pen.font = `750 100px ${getComputedStyle(ruler.current).fontFamily}`;
    void document.fonts.ready.then(() => setMeasured({ text: children, widths: letters(children).map((letter) => pen.measureText(letter).width / 100) }));
  }, [children]);
  const widths = measured?.text === children ? measured.widths : marks.map(wide);
  const total = widths.reduce((sum, width) => sum + width, 0);
  const [, top] = nice([0, Math.max(...data.map(({ value }) => value))], { count: 4, zero: true });
  const say = (value: number): string => `${formatNumber(value, { maximumFractionDigits: 1 })}${unit}`;

  /** Where the line runs at a place, with the left end lifting first. */
  const shape = (plot: Plot) => {
    const span = plot.right - plot.left;
    const level = (plot.top + plot.bottom) / 2 + 12;
    const measured = (x: number): number => {
      const at = Math.max(0, Math.min(1, (x - plot.left) / (span || 1))) * (data.length - 1);
      const before = data[Math.floor(at)]?.value ?? 0;
      const after = data[Math.ceil(at)]?.value ?? before;
      return plot.bottom - ((before + (after - before) * (at % 1)) / (top || 1)) * (plot.bottom - plot.top);
    };
    return (x: number): number => {
      const share = (x - plot.left) / (span || 1);
      const lift = Math.max(0, Math.min(1, rise * 1.5 - share * 0.5));
      return level + (measured(x) - level) * lift;
    };
  };

  return (
    <>
      <Style name="riding-headline">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-riding-headline', className)}
        height={height}
        margin={{ left: 8, right: 8, top: 56, bottom: 26 }}
        table={{ columns: ['Week', unit], rows: data.map(({ name, value }) => [name, say(value)]) }}
        before={() => (
          <>
            <h3 className="sp-sr">{children}</h3>
            <div className="sp-riding-headline-bar">
              <button type="button" className="sp-riding-headline-button" aria-pressed={up} onClick={() => setUp(!up)}>
                {action}
              </button>
            </div>
          </>
        )}
        explore={(plot) => {
          const line = shape(plot);
          const x = (index: number): number => plot.left + ((plot.right - plot.left) * index) / Math.max(1, data.length - 1);
          return {
            count: data.length,
            at: (index) => [x(index), line(x(index))],
            text: (index) => `${data[index]?.name}: ${say(data[index]?.value ?? 0)}`,
            tip: (index) => (
              <>
                <b>{say(data[index]?.value ?? 0)}</b>
                {data[index]?.name}
              </>
            ),
          };
        }}
      >
        {(plot) => {
          const line = shape(plot);
          const span = plot.right - plot.left;
          const size = Math.min(40, (span * 0.96) / total);
          const path = Array.from({ length: 81 }, (_, step) => {
            const x = plot.left + (span * step) / 80;
            return `${step ? 'L' : 'M'}${x.toFixed(1)} ${line(x).toFixed(1)}`;
          }).join('');
          let across = plot.left + (span - total * size) / 2;
          const first = data[0]?.value ?? 0;
          const last = data.at(-1)?.value ?? 0;
          return (
            <>
              <g style={{ opacity: rise }}>
                <line className="sp-base" x1={plot.left} x2={plot.right} y1={plot.bottom} y2={plot.bottom} />
                <g className="sp-axis">
                  <text x={plot.left} y={plot.bottom + 18}>{`${data[0]?.name}, ${say(first)}`}</text>
                  <text x={plot.right} y={plot.bottom + 18} textAnchor="end">{`${data.at(-1)?.name}, ${say(last)}`}</text>
                </g>
              </g>
              <path className="sp-riding-headline-line" d={path} />
              <circle className="sp-riding-headline-dot" cx={plot.left} cy={line(plot.left)} r={5 * rise} />
              <circle className="sp-riding-headline-dot" cx={plot.right} cy={line(plot.right)} r={5 * rise} />
              {marks.map((letter, index) => {
                const room = (widths[index] ?? 0) * size;
                const x = across + room / 2;
                across += room;
                const slope = Math.atan2(line(x + 24) - line(x - 24), 48);
                // A leaning letter swings sideways about its foot. Set it back, so the spacing stays as it was lying level.
                const swung = (11 + size * 0.34) * Math.sin(slope);
                return (
                  <text key={index} ref={index ? undefined : ruler} className="sp-riding-headline-letter" textAnchor="middle" style={{ fontSize: size }} transform={`translate(${(x - swung).toFixed(2)} ${line(x - swung).toFixed(2)}) rotate(${((slope * 180) / Math.PI).toFixed(2)})`} y={-11}>
                    {letter}
                  </text>
                );
              })}
            </>
          );
        }}
      </Chart>
    </>
  );
}
