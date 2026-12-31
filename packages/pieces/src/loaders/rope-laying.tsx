'use client';

import { useEffect, useId, useMemo, useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring, type Spring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const W = 320;
const MID = 64;
const FROM = 30;
const TO = 280;

const css = `
.sp-rope-laying{display:grid;gap:12px;width:min(100%,420px)}
.sp-rope-laying svg{width:100%;height:auto;overflow:visible}
[dir=rtl] .sp-rope-laying svg{scale:-1 1}
.sp-rope-laying-rope{transform-origin:center;transform-box:fill-box}
.sp-rope-laying[data-done] .sp-rope-laying-rope{animation:sp-rope-laying-pluck var(--sp-loose)}
.sp-rope-laying-block{transition:translate var(--sp-move),opacity 200ms}
.sp-rope-laying[data-done] .sp-rope-laying-block{translate:14px 40px;opacity:0}
.sp-rope-laying-whip{opacity:0;transition:opacity 160ms}
.sp-rope-laying[data-done] .sp-rope-laying-whip{opacity:1;transition-delay:160ms}
@keyframes sp-rope-laying-pluck{30%{scale:1 1.45}60%{scale:1 .8}}
@media (prefers-reduced-motion:reduce){.sp-rope-laying .sp-rope-laying-rope{animation:none}.sp-rope-laying-block{transition:opacity 200ms}}
.sp-rope-laying ul{display:grid;gap:4px}
.sp-rope-laying li{display:flex;align-items:center;gap:8px;color:var(--sp-quiet);font-size:14px}
.sp-rope-laying li b{margin-inline-start:auto;font-weight:500;font-variant-numeric:tabular-nums}
.sp-rope-laying li[data-slow]{color:var(--sp-ink);font-weight:600}
.sp-rope-laying li i{width:14px;height:6px;border-radius:3px;flex:none}
@media (forced-colors:active){.sp-rope-laying li i{background:CanvasText!important}}
`;

/** The twisted rope: short lengths of each yarn, drawn back to front so they pass over and under. */
const twist = (yarns: number) => Array.from({ length: yarns }, (_, yarn) => {
  const pitch = 44;
  return Array.from({ length: Math.ceil((TO - FROM) / (pitch / 6)) }, (_, step) => {
    const from = FROM + step * (pitch / 6);
    const turn = (x: number): number => ((x - FROM) / pitch) * Math.PI * 2 + (yarn * Math.PI * 2) / yarns;
    const points = Array.from({ length: 5 }, (_, at) => {
      const x = Math.min(TO, from + (at * pitch) / 6 / 4);
      return `${x.toFixed(1)} ${(MID + Math.sin(turn(x)) * 11).toFixed(1)}`;
    });
    return { yarn, d: `M${points.join('L')}`, depth: Math.cos(turn(from + pitch / 12)) };
  });
})
  .flat()
  .sort((a, b) => a.depth - b.depth);

/** Carries each yarn to its new length on a spring, and only while the rope can be seen. */
function useLengths(targets: readonly number[], root: { current: Element | null }): readonly number[] {
  const [shown, setShown] = useState(targets);
  const springs = useRef<Spring[]>([]);
  const wake = useFrame(root, (frame) => {
    setShown(springs.current.map((spring) => spring.step(frame)));
    return springs.current.some((spring) => !spring.resting);
  });
  const key = targets.join();
  useEffect(() => {
    springs.current = key.split(',').map((text, index) => {
      const spring = springs.current[index] ?? createSpring(Number(text), 'settle');
      spring.target = Number(text);
      return spring;
    });
    wake();
  }, [key, wake]);
  return shown.length === targets.length ? shown : targets;
}

export interface RopeLayingProps extends ComponentProps<'div'> {
  /** The tasks running side by side, up to five, with how far each is from 0 to 1. */
  tasks: readonly { name: string; done: number }[];
  /** What the whole rope stands for. */
  label?: string;
}

/**
 * One yarn for each parallel task, run into a block that twists them into rope.
 * The block can only go as far as the slowest yarn, and the quick ones hang slack.
 */
export function RopeLaying({ tasks, label = 'Progress', className, ...props }: RopeLayingProps) {
  const clip = useId();
  const root = useRef<HTMLDivElement>(null);
  const done = useLengths(tasks.map((task) => Math.min(1, Math.max(0, task.done))), root);
  const least = tasks.length ? Math.min(...done) : 0;
  const block = FROM + (TO - FROM) * least;
  const finished = least >= 0.999;
  const slowest = finished ? -1 : done.indexOf(Math.min(...done));
  // Every task gets a strand of its own. Fewer than three would not look like rope.
  const strands = Math.min(5, Math.max(3, tasks.length));
  const parts = useMemo(() => twist(strands), [strands]);
  const color = (index: number): string => `var(--sp-${(index % 8) + 1})`;
  const spread = (index: number): number => MID + (index - (tasks.length - 1) / 2) * Math.min(30, 96 / Math.max(1, tasks.length - 1));
  return (
    <>
      <Style name="rope-laying">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-rope-laying', className)} data-done={finished || undefined}>
        <svg viewBox={`0 0 ${W} 132`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(least * 100)}>
          <clipPath id={clip}>
            <rect x={FROM} y="0" width={block - FROM} height="132" />
          </clipPath>
          {/* The yarns still to be laid. A quick task has paid out more than the block has taken, so it sags. */}
          {!finished &&
            tasks.map((task, index) => {
              const slack = Math.min(1, ((done[index] ?? 0) - least) * 2.2);
              const y = spread(index);
              const middle = (block + W - 18) / 2;
              return (
                <path key={task.name} d={`M${block} ${MID}C${block + 26} ${y} ${block + 26} ${y} ${Math.min(middle, W - 40)} ${y + slack * 22}S${W - 40} ${y} ${W - 12} ${y}`} fill="none" stroke={color(index)} strokeWidth={index === slowest ? 6 : 4} strokeLinecap="round" />
              );
            })}
          {tasks.map((task, index) => (
            <g key={task.name}>
              {!finished && <rect x={W - 16} y={spread(index) - 9} width="10" height="18" rx="3" fill={(done[index] ?? 0) >= 0.999 ? color(index) : 'var(--sp-card)'} stroke="var(--sp-ink)" strokeWidth="2" />}
            </g>
          ))}
          <g className="sp-rope-laying-rope">
            <g clipPath={`url(#${clip})`} fill="none" strokeLinecap="round">
              {parts.map((part, index) => (
                <g key={index}>
                  <path d={part.d} stroke="var(--sp-ink)" strokeWidth="14" strokeLinecap="butt" />
                  <path d={part.d} stroke={color(part.yarn % Math.max(1, tasks.length))} strokeWidth="11" />
                </g>
              ))}
            </g>
          </g>
          <circle cx={FROM - 8} cy={MID} r="11" fill="none" stroke="var(--sp-ink)" strokeWidth="6" />
          {/* The block, a cone of grooved wood that rides on a sledge. */}
          {/* When the last yarn is in, the block drops away and the end is whipped so it cannot unravel. */}
          <g className="sp-rope-laying-whip" transform={`translate(${TO} ${MID})`}>
            <rect x="-9" y="-19" width="18" height="38" rx="5" fill="var(--sp-ink)" />
            <path d="M-4 -15V15M1 -15V15M6 -14V14" stroke="var(--sp-card)" strokeWidth="1.5" />
          </g>
          <g style={{ translate: `${block}px ${MID}px` }}>
            <g className="sp-rope-laying-block">
            <path d="M-11 -23L16 -12Q21 0 16 12L-11 23Z" fill="#c98a3c" stroke="var(--sp-ink)" strokeWidth="2.500" strokeLinejoin="round" />
            <path d="M-9 -8L17 -4M-9 8L17 4" stroke="var(--sp-ink)" strokeWidth="1.500" />
            <path d="M-3 21V40M-16 42H12" stroke="var(--sp-ink)" strokeWidth="3.500" strokeLinecap="round" />
            </g>
          </g>
        </svg>
        <ul>
          {tasks.map((task, index) => (
            <li key={task.name} data-slow={index === slowest || undefined}>
              <i style={{ background: color(index) }} />
              {task.name}
              <b>{Math.round((done[index] ?? 0) * 100)}%</b>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
