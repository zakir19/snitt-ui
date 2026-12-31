'use client';

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { AxisX, AxisY, Chart, type ChartProps, type Plot } from '../kit/chart.tsx';
import { useFrame } from '../kit/live.ts';
import { spotOn } from '../kit/pointer.ts';
import { extent, formatNumber, linear, nice } from '../kit/scale.ts';
import { line, type Point } from '../kit/shape.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a chart is always drawn left to right, so its margins are sides
const css = `
.sp-hummed-line-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:6px;direction:initial}
.sp-hummed-line-head b{display:block;font-size:36px;line-height:1.05;letter-spacing:-.03em}
.sp-hummed-line-head span{font-size:13px;color:var(--sp-quiet)}
.sp-hummed-line-play{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-width:112px;min-height:44px;padding:0 16px;border-radius:22px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press)}
.sp-hummed-line-play:active{scale:.95}
.sp-hummed-line-string{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.sp-hummed-line-sung{fill:none;stroke:var(--sp-tone);stroke-width:3.5;stroke-linejoin:round;stroke-linecap:round}
.sp-hummed-line-echo{fill:none;stroke:var(--sp-tone);stroke-width:2;stroke-linejoin:round;opacity:.35}
.sp-hummed-line-peg{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.5}
.sp-hummed-line-peg[data-sung]{fill:var(--sp-tone);stroke:var(--sp-tone)}
.sp-hummed-line-bead circle{fill:var(--sp-tone);stroke:var(--sp-card);stroke-width:2.5}
.sp-hummed-line-bead path{fill:none;stroke:var(--sp-on-tone);stroke-width:1.8;stroke-linecap:round}
.sp-hummed-line-bead ellipse{fill:var(--sp-on-tone)}
.sp-hummed-line-note{fill:none;stroke:var(--sp-tone-ink);stroke-width:2;stroke-linecap:round;animation:sp-hummed-line-float 1100ms var(--sp-out) forwards;opacity:0}
.sp-hummed-line-surface{position:absolute;inset:0;touch-action:pan-y;cursor:pointer;border-radius:8px}
@keyframes sp-hummed-line-float{0%{translate:0 6px;opacity:0;scale:.5}20%{opacity:1}100%{translate:10px -30px;opacity:0;scale:1}}
.sp-hummed-line-note{transform-box:fill-box}
@media (prefers-reduced-motion:reduce){.sp-hummed-line-play{transition:none}.sp-hummed-line-note{animation:none}}
@media (forced-colors:active){.sp-hummed-line-play{border:1px solid}.sp-hummed-line-sung{stroke:Highlight}}
`;

export interface HummedLineProps extends Omit<ChartProps, 'table' | 'children' | 'explore' | 'overlay' | 'before' | 'margin'> {
  /** One number per step, oldest first. */
  data: readonly { name: string; value: number }[];
  /** What a value counts, such as “jackets”. */
  unit: string;
  /** How long the whole line takes to sing, in seconds. */
  seconds?: number;
}

interface Voice {
  context: AudioContext;
  tone: OscillatorNode;
  loud: GainNode;
}

/** A line you can hear. Press play and a bead sings its way along it, higher for more, and the string hums behind it. */
export function HummedLine({ data, unit, seconds = 7, className, height = 250, ...props }: HummedLineProps) {
  const last = Math.max(0, data.length - 1);
  const [place_, setPlace] = useState({ at: 0, hum: 0, time: 0 });
  const [playing, setPlaying] = useState(false);
  const run = useRef({ at: 0, hum: 0 });
  const voice = useRef<Voice | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [low, high] = extent(data.map(({ value }) => value));
  const domain = nice([0, high], { count: 6, zero: true });

  const between = (at: number): number => {
    const index = Math.min(last, Math.floor(at));
    const from = data[index]?.value ?? 0;
    return from + ((data[Math.min(last, index + 1)]?.value ?? from) - from) * (at - index);
  };
  /** Two octaves from the lowest value to the highest. */
  const pitch = (value: number): number => (value - low) / (high - low || 1);
  const frequency = (value: number): number => 220 * 2 ** (pitch(value) * 2);

  /** Sound only ever starts from a press or a key, as browsers ask. */
  const open = (): Voice | null => {
    if (voice.current) return voice.current;
    if (typeof AudioContext === 'undefined') return null;
    const context = new AudioContext();
    const tone = context.createOscillator();
    const loud = context.createGain();
    tone.type = 'triangle';
    loud.gain.value = 0;
    tone.connect(loud).connect(context.destination);
    tone.start();
    return (voice.current = { context, tone, loud });
  };
  const sing = (value: number, hold?: number): void => {
    const own = open();
    if (!own) return;
    void own.context.resume();
    const now = own.context.currentTime;
    own.tone.frequency.setTargetAtTime(frequency(value), now, 0.03);
    own.loud.gain.cancelScheduledValues(now);
    own.loud.gain.setTargetAtTime(0.12, now, 0.02);
    if (hold) own.loud.gain.setTargetAtTime(0, now + hold, 0.06);
  };
  const hush = (): void => {
    const own = voice.current;
    if (own) own.loud.gain.setTargetAtTime(0, own.context.currentTime, 0.04);
  };
  useEffect(
    () => () => {
      void voice.current?.context.close();
      voice.current = null;
    },
    [],
  );

  const wake = useFrame(box, ({ delta, time, still }) => {
    const state = run.current;
    if (playing && !still) {
      state.at = Math.min(last, state.at + (delta * last) / seconds);
      state.hum = 1;
      sing(between(state.at), state.at >= last ? 0.3 : undefined);
      if (state.at >= last) setPlaying(false);
    } else state.hum *= Math.exp(-delta * 3);
    setPlace({ at: state.at, hum: state.hum, time });
    return playing || state.hum > 0.03;
  });

  const toggle = (): void => {
    if (playing) {
      hush();
      return setPlaying(false);
    }
    if (run.current.at >= last) run.current.at = 0;
    sing(between(run.current.at));
    setPlaying(true);
    wake();
  };
  const sound = (at: number): void => {
    const next = Math.max(0, Math.min(last, at));
    run.current = { at: next, hum: 1 };
    setPlaying(false);
    sing(data[next]?.value ?? 0, 0.25);
    wake();
  };
  const key = (event: KeyboardEvent): void => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      return toggle();
    }
    const at = Math.round(run.current.at);
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, PageUp: at + 3, PageDown: at - 3, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    sound(to);
  };

  const at = place_.at;
  const step = data[Math.round(at)];
  const scales = (plot: Plot) => ({ x: linear([0, last || 1], [plot.left + 14, plot.right]), y: linear(domain, [plot.bottom, plot.top]) });

  return (
    <>
      <Style name="hummed-line">{css}</Style>
      <Chart
        {...props}
        className={classes('sp-hummed-line', className)}
        height={height}
        margin={{ left: 40, right: 16, top: 26, bottom: 26 }}
        table={{ columns: ['Step', unit], rows: data.map(({ name, value }) => [name, formatNumber(value)]) }}
        before={() => (
          <div className="sp-hummed-line-head" ref={box}>
            <div>
              <b>{formatNumber(step?.value ?? 0)}</b>
              <span>
                {unit}, {step?.name}
              </span>
            </div>
            <button type="button" className="sp-hummed-line-play" onClick={toggle}>
              <svg width="12" height="14" viewBox="0 0 12 14" fill="currentColor" aria-hidden="true">
                <path d={playing ? 'M1 1h3.500v12H1zM7.500 1H11v12H7.500z' : 'M1 1l10 6-10 6Z'} />
              </svg>
              {playing ? 'Pause' : 'Play'}
            </button>
          </div>
        )}
        overlay={(plot) => (
          <div
            className="sp-hummed-line-surface"
            role="slider"
            tabIndex={0}
            aria-label="Sound one point at a time"
            aria-valuemin={0}
            aria-valuemax={last}
            aria-valuenow={Math.round(at)}
            aria-valuetext={`${step?.name}: ${formatNumber(step?.value ?? 0)} ${unit}`}
            onKeyDown={key}
            onPointerDown={(event: PointerEvent<HTMLElement>) => {
              sound(Math.round(scales(plot).x.invert(spotOn(event.currentTarget, event).x)));
            }}
          />
        )}
      >
        {(plot) => {
          const { x, y } = scales(plot);
          const beadX = x(at);
          const beadY = y(between(at));
          const wavelength = 5.5 - pitch(between(at)) * 3;
          // The string shakes behind the bead, quicker for a higher note, and dies away with distance.
          const string = (from: number, to: number, swing = Math.sin(place_.time * 38)): Point[] => {
            const steps = Math.max(1, Math.ceil((to - from) * 12));
            return Array.from({ length: steps + 1 }, (_, index): Point => {
              const t = from + ((to - from) * index) / steps;
              const behind = beadX - x(t);
              const shake = behind > 0 ? 14 * place_.hum * Math.sin(behind / wavelength) * swing * Math.exp(-behind / 55) * Math.min(1, behind / 14) : 0;
              return [x(t), y(between(t)) + shake];
            });
          };
          return (
            <>
              <AxisY plot={plot} base={y(0)} ticks={y.ticks(4).map((value) => ({ at: y(value), label: formatNumber(value) }))} />
              <AxisX plot={plot} ticks={data.map(({ name }, index) => ({ at: x(index), label: name }))} />
              <path className="sp-hummed-line-string" d={line(string(at, last))} />
              {/* The two ends of its swing, faintly: a shaking string looks like this to the eye. */}
              {place_.hum > 0.1 && at > 0 && [1, -1].map((swing) => <path key={swing} className="sp-hummed-line-echo" d={line(string(0, at, swing))} />)}
              {at > 0 && <path className="sp-hummed-line-sung" d={line(string(0, at))} />}
              {data.map(({ name, value }, index) => (
                <circle key={name} className="sp-hummed-line-peg" data-sung={index <= at || undefined} cx={x(index)} cy={y(value)} r={3} />
              ))}
              {data.map(({ name, value }, index) =>
                playing && index <= at && index > at - 2 ? (
                  <g key={name} transform={`translate(${x(index)} ${y(value) - 16})`}>
                    <path className="sp-hummed-line-note" d="M0 0a3 2.500 0 1 1-.1-.1ZM0 0V-13q1 4 6 5" />
                  </g>
                ) : null,
              )}
              <g className="sp-hummed-line-bead" transform={`translate(${beadX} ${beadY})`}>
                <circle r="11" />
                <path d="M-5.500-2.500q2 2 4 0M1.500-2.500q2 2 4 0" />
                <ellipse cy="4" rx={2 + place_.hum} ry={0.8 + place_.hum * (1.4 + pitch(between(at)) * 1.6)} />
              </g>
            </>
          );
        }}
      </Chart>
    </>
  );
}
