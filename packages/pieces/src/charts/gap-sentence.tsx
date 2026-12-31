'use client';

import { useState, type ComponentProps, type KeyboardEvent } from 'react';
import { Chart, useTween } from '../kit/chart.tsx';
import { formatNumber } from '../kit/scale.ts';
import { bar } from '../kit/shape.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-gap-sentence-line{margin:0 0 10px;font-size:18px;font-weight:600;line-height:44px;letter-spacing:-.01em}
.sp-gap-sentence-word{position:relative;display:inline-flex;align-items:center;gap:6px;height:36px;margin-inline:2px;padding:0 8px 0 10px;border-radius:9px;background:var(--sp-tone-soft);color:var(--sp-tone-ink);vertical-align:middle;margin-top:-4px;transition:scale var(--sp-press)}
.sp-gap-sentence-word:active{scale:.94}
.sp-gap-sentence-word::before{content:'';position:absolute;inset:-4px 0}
.sp-gap-sentence-drum{display:grid;overflow:clip;line-height:32px;text-align:center}
.sp-gap-sentence-drum span{grid-area:1/1;white-space:nowrap;translate:0 var(--way);opacity:0;transition:translate var(--sp-move),opacity 120ms}
.sp-gap-sentence-drum span[data-on]{opacity:1;translate:0 0}
.sp-gap-sentence-word svg{width:8px;height:14px;fill:none;stroke:currentColor;stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}
.sp-gap-sentence-row{transition:translate 560ms cubic-bezier(.3,1.1,.4,1) calc(var(--i)*18ms)}
.sp-gap-sentence-row .sp-gap-sentence-name{font-size:14px;font-weight:500}
.sp-gap-sentence-row .sp-gap-sentence-value{font-size:14px;font-weight:700}
.sp-gap-sentence-row[data-sinks="0"]{animation:sp-gap-sentence-under 560ms var(--sp-out)}
.sp-gap-sentence-row[data-sinks="1"]{animation:sp-gap-sentence-below 560ms var(--sp-out)}
@keyframes sp-gap-sentence-under{12%,58%{opacity:0}}
@keyframes sp-gap-sentence-below{12%,58%{opacity:0}}
.sp-gap-sentence-track{fill:var(--sp-soft)}
.sp-gap-sentence-bar{fill:var(--sp-1)}
.sp-gap-sentence-row[data-active] .sp-gap-sentence-track{stroke:var(--sp-ink);stroke-width:1.5}
@media (prefers-reduced-motion:reduce){.sp-gap-sentence-row,.sp-gap-sentence-word{transition:none}.sp-gap-sentence-drum span{transition:opacity 150ms}.sp-gap-sentence-row[data-sinks]{animation:none}}
@media (forced-colors:active){.sp-gap-sentence-bar{fill:CanvasText}.sp-gap-sentence-word{border:1px solid}}
`;

export interface Gap {
  /** What the word chooses, such as “Store”. */
  name: string;
  /** The words it can be. */
  options: readonly string[];
}

export interface GapSentenceProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the chart shows, in words. */
  label: string;
  /** The sentence: plain text, with a gap wherever a word can change. */
  sentence: readonly (string | Gap)[];
  /** The bars for the chosen words, in the order of the gaps. Keep the same names for every choice. */
  answer: (words: string[]) => readonly { name: string; value: number }[];
  /** Writes a value for the chosen words. */
  format?: (value: number, words: string[]) => string;
}

const ROW = 44;

/** A sentence with words you can change. Press one and it rolls to the next, and the same bars travel to their new lengths and places. */
export function GapSentence({ label, sentence, answer, format = (value) => formatNumber(value), className, ...props }: GapSentenceProps) {
  const gaps = sentence.filter((part): part is Gap => typeof part !== 'string');
  const [state, setState] = useState<{ picked: readonly number[]; before: readonly string[]; turn: number }>(() => ({ picked: gaps.map(() => 0), before: [], turn: 0 }));
  const { picked, before, turn } = state;
  const wordsOf = (choice: readonly number[]): string[] => gaps.map((gap, index) => gap.options[choice[index] ?? 0] ?? '');
  const order = (list: readonly { name: string; value: number }[]): string[] => [...list].sort((a, b) => b.value - a.value).map(({ name }) => name);
  const words = wordsOf(picked);
  const rows = answer(words);
  const ranked = [...rows].sort((a, b) => b.value - a.value);
  const most = Math.max(1, ...rows.map(({ value }) => value));
  // Lengths are shares of the longest bar, so they travel on one scale. Numbers count along.
  const shares = useTween(rows.map(({ value }) => value / most), { bounce: 0, duration: 460 });
  const counts = useTween(rows.map(({ value }) => value), { bounce: 0, duration: 460 });

  const step = (gap: number, by: number): void => {
    const count = gaps[gap]?.options.length ?? 1;
    setState((old) => ({
      picked: old.picked.map((value, index) => (index === gap ? (value + by + count) % count : value)),
      before: order(answer(wordsOf(old.picked))),
      turn: old.turn + 1,
    }));
  };
  const keys = (gap: number, event: KeyboardEvent): void => {
    const by = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    step(gap, by);
  };

  return (
    <>
      <Style name="gap-sentence">{css}</Style>
      <Chart
        {...props}
        label={label}
        className={classes('sp-gap-sentence', className)}
        height={rows.length * ROW}
        margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
        initialWidth={320}
        table={{ columns: ['Item', words.join(', ')], rows: ranked.map(({ name, value }) => [name, format(value, words)]) }}
        explore={(plot) => ({
          count: ranked.length,
          at: (index) => [plot.width * ((ranked[index]?.value ?? 0) / most), index * ROW + 20],
          find: (_, y) => Math.max(0, Math.min(ranked.length - 1, Math.floor(y / ROW))),
          text: (index) => `${index + 1}. ${ranked[index]?.name}: ${format(ranked[index]?.value ?? 0, words)}`,
          tip: (index) => `Number ${index + 1} of ${ranked.length}`,
        })}
        before={() => (
          <p className="sp-gap-sentence-line">
            {sentence.map((part, at) => {
              if (typeof part === 'string') return part;
              const own = gaps.indexOf(part);
              const chosen = picked[own] ?? 0;
              return (
                <button key={at} type="button" className="sp-gap-sentence-word" aria-label={`${part.name}: ${words[own]}. Change`} onClick={() => step(own, 1)} onKeyDown={(event) => keys(own, event)}>
                  <span className="sp-gap-sentence-drum">
                    {part.options.map((option, index) => (
                      // The next word waits below, the one that left has gone up.
                      <span key={option} data-on={index === chosen || undefined} style={vars({ '--way': (index - chosen + part.options.length) % part.options.length === 1 ? '100%' : '-100%' })}>
                        {option}
                      </span>
                    ))}
                  </span>
                  <svg viewBox="0 0 8 14" aria-hidden="true">
                    <path d="M1 5l3-3 3 3M1 9l3 3 3-3" />
                  </svg>
                </button>
              );
            })}
          </p>
        )}
      >
        {(plot) =>
          rows.map((row, index) => {
            const rank = ranked.indexOf(row);
            // A row on its way down ducks out of sight, so the one passing over it can be read.
            const sinks = before.length > 0 && rank > before.indexOf(row.name);
            return (
              <g key={row.name} className="sp-gap-sentence-row" data-sinks={sinks ? turn % 2 : undefined} data-active={plot.active === rank || undefined} style={{ ...vars({ '--i': rank }), translate: `0 ${rank * ROW}px` }}>
                <text className="sp-gap-sentence-name" y="17">
                  {row.name}
                </text>
                <text className="sp-gap-sentence-value" x={plot.width} y="17" textAnchor="end">
                  {format(Math.round(counts[index] ?? row.value), words)}
                </text>
                <path className="sp-gap-sentence-track" d={bar(0, 25, plot.width, 12, 4, 'right')} />
                <path className="sp-gap-sentence-bar" d={bar(0, 25, plot.width * (shares[index] ?? 0), 12, 4, 'right')} />
              </g>
            );
          })
        }
      </Chart>
      <span className="sp-sr" role="status">
        {`${ranked[0]?.name} leads with ${format(ranked[0]?.value ?? 0, words)}`}
      </span>
    </>
  );
}
