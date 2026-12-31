'use client';

import { useState, type ComponentProps } from 'react';
import { Chart, useTween } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its sides are sides
const css = `
.sp-justified-share-bar{display:flex;gap:2px;margin-bottom:12px;padding:3px;border-radius:11px;background:var(--sp-soft)}
.sp-justified-share-tab{flex:1;min-height:34px;border-radius:8px;font-size:13px;font-weight:600;transition:background-color 160ms,color 160ms,scale var(--sp-press)}
.sp-justified-share-tab:active{scale:.95}
.sp-justified-share-tab[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper)}
.sp-justified-share .sp-justified-share-word{letter-spacing:-.01em;fill:var(--sp-ink)}
.sp-justified-share .sp-justified-share-word[data-odd]{fill:var(--sp-1)}
.sp-justified-share-rule{fill:none;stroke:var(--sp-edge);stroke-width:1.500}
.sp-justified-share .sp-justified-share-figure{font-size:15px;font-weight:700}
.sp-justified-share .sp-justified-share-change{font-size:12px;fill:var(--sp-quiet)}
.sp-justified-share-lit{fill:var(--sp-soft);opacity:0;transition:opacity 140ms}
.sp-justified-share-lit[data-on]{opacity:1}
@media (prefers-reduced-motion:reduce){.sp-justified-share-tab,.sp-justified-share-lit{transition:none}}
@media (forced-colors:active){.sp-justified-share .sp-justified-share-word{fill:CanvasText}.sp-justified-share .sp-justified-share-word[data-odd]{fill:LinkText}}
`;

export interface JustifiedShareProps extends Omit<ComponentProps<'figure'>, 'children' | 'ref'> {
  /** What the chart shows, in words. */
  label: string;
  /** The words of the line. Short ones read best. */
  categories: readonly string[];
  /** One entry per period, with a value for each category in the same order. */
  periods: readonly { name: string; values: readonly number[] }[];
  /** What a value counts, such as “sales”. */
  unit: string;
  /** Height of the letters in pixels. */
  size?: number;
}

const GAP = 6;

/** One line of type that splits a whole: every name is stretched or squeezed to exactly its share, and set again when the period changes. */
export function JustifiedShare({ label, categories, periods, unit, size = 108, className, ...props }: JustifiedShareProps) {
  const [picked, setPicked] = useState(0);
  const sharesOf = (index: number): number[] => {
    const values = periods[index]?.values ?? [];
    const total = values.reduce((sum, value) => sum + value, 0) || 1;
    return categories.map((_, place) => (values[place] ?? 0) / total);
  };
  const target = sharesOf(picked);
  const shares = useTween(target, { bounce: 0.22, duration: 620 });
  const before = picked > 0 ? sharesOf(picked - 1) : null;
  const whole = shares.reduce((sum, share) => sum + share, 0) || 1;
  const top = 8;

  return (
    <>
      <Style name="justified-share">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-justified-share', className)}
        height={Math.round(size * 0.73 + 80)}
        margin={{ left: 0, right: 0 }}
        table={{ columns: ['Name', ...periods.map(({ name }) => `${name}, ${unit}`)], rows: categories.map((name, place) => [name, ...periods.map(({ values }) => formatNumber(values[place] ?? 0))]) }}
        before={() => (
          <div className="sp-justified-share-bar" role="group" aria-label="Period">
            {periods.map(({ name }, index) => (
              <button key={name} type="button" className="sp-justified-share-tab" aria-pressed={picked === index} onClick={() => setPicked(index)}>
                {name}
              </button>
            ))}
          </div>
        )}
        explore={(plot) => {
          const middle = (place: number): number => (target.slice(0, place).reduce((sum, share) => sum + share, 0) + (target[place] ?? 0) / 2) * plot.width;
          return {
            count: categories.length,
            at: (place) => [middle(place), top],
            find: (x) => {
              let edge = 0;
              const found = target.findIndex((share) => x < (edge += share * plot.width));
              return found < 0 ? categories.length - 1 : found;
            },
            text: (place) => `${categories[place]}: ${Math.round((target[place] ?? 0) * 100)}% of ${unit}, ${formatNumber(periods[picked]?.values[place] ?? 0)}`,
            tip: (place) => (
              <>
                <b>{formatNumber(periods[picked]?.values[place] ?? 0)}</b>
                {`${categories[place]}, ${unit}`}
              </>
            ),
          };
        }}
      >
        {(plot) => {
          // Letters grow with the line: tall ones squeezed into a narrow space cannot be read.
          const letters = Math.min(size, plot.width * 0.2);
          const base = top + size * 0.73;
          let edge = 0;
          return categories.map((name, place) => {
            const width = ((shares[place] ?? 0) / whole) * plot.width;
            const from = edge;
            edge += width;
            const left = from + (place ? GAP / 2 : 0);
            const room = Math.max(1, width - (place && place < categories.length - 1 ? GAP : GAP / 2));
            // Squeezed names are set lighter, so their counters stay open. Stretched ones carry more weight.
            const weight = Math.round(Math.max(450, Math.min(800, 380 + (room / (name.length * letters * 0.56)) * 330)));
            const change = before ? Math.round(((target[place] ?? 0) - (before[place] ?? 0)) * 100) : null;
            return (
              <g key={name}>
                <rect className="sp-justified-share-lit" data-on={plot.active === place || undefined} x={from} y={0} width={width} height={plot.height - 6} rx={6} />
                <text className="sp-justified-share-word" data-odd={place % 2 ? '' : undefined} x={left.toFixed(2)} y={base} textLength={room.toFixed(2)} lengthAdjust="spacingAndGlyphs" style={{ fontSize: Number(letters.toFixed(1)), fontWeight: weight }}>
                  {name}
                </text>
                {/* The mark a typesetter would draw under a measure. */}
                <path className="sp-justified-share-rule" d={`M${(left + 0.75).toFixed(2)} ${base + 20}v10M${(left + 0.75).toFixed(2)} ${base + 25}H${(left + room - 0.75).toFixed(2)}M${(left + room - 0.75).toFixed(2)} ${base + 20}v10`} />
                <text className="sp-justified-share-figure" x={left + room / 2} y={base + 48} textAnchor="middle">
                  {`${Math.round(((shares[place] ?? 0) / whole) * 100)}%`}
                </text>
                <text className="sp-justified-share-change" x={left + room / 2} y={base + 64} textAnchor="middle">
                  {change === null ? '' : change > 0 ? `+${change}` : change === 0 ? 'same' : `−${-change}`}
                </text>
              </g>
            );
          });
        }}
      </Chart>
    </>
  );
}
