'use client';

import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { useFrame, useReducedMotion, type Frame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const W = 320;
const H = 230;
/** Where the message rests on your side, on theirs, and on the cord. */
const HOME = { x: 66, y: 196 };
const THERE = { x: 254, y: 196 };
const CORD = { x: 172, y: 104 };

const css = `
.sp-net-cord{position:relative;width:min(100%,${W}px);border-radius:16px;background:var(--sp-card);padding-block-end:12px}
.sp-net-cord-court{position:relative;direction:ltr;width:100%;aspect-ratio:${W}/${H}}
.sp-net-cord svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sp-net-cord-ball{position:absolute;left:0;top:0;display:flex;justify-content:center;width:0;translate:0 -50%}
.sp-net-cord-bubble{flex:none;width:max-content;max-width:136px;padding:8px 10px;border-radius:16px 16px 16px 4px;background:var(--sp-tone);color:var(--sp-on-tone);border:1px solid transparent;font-size:14px;font-weight:500;line-height:1.3;text-align:center}
.sp-net-cord[data-state=failed] .sp-net-cord-bubble{background:var(--sp-soft);color:var(--sp-ink);border:1.5px dashed var(--sp-bad)}
.sp-net-cord-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin-inline:16px}
.sp-net-cord-note{font-size:14px;color:var(--sp-quiet)}
.sp-net-cord[data-state=failed] .sp-net-cord-note{color:var(--sp-bad-ink);font-weight:600}
.sp-net-cord-button{min-height:40px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press),opacity 150ms}
.sp-net-cord-button:active{scale:.95}
.sp-net-cord-button[aria-disabled=true]{opacity:.45}
@media (prefers-reduced-motion:reduce){.sp-net-cord-button{transition:none}}
`;

interface Pose {
  x: number;
  y: number;
  turn: number;
  squash: number;
}

const rest = (at: { x: number; y: number }): Pose => ({ ...at, turn: 0, squash: 0 });

/** One arc of a thrown thing: straight across, and down again under its own weight. */
function arc(t: number, from: { x: number; y: number }, to: { x: number; y: number }, peak: number): { x: number; y: number } {
  return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - peak * 4 * t * (1 - t) };
}

/** Flight of a message that catches the cord: up, a hop, back down, and two small bounces. */
function fault(time: number): Pose & { done: boolean } {
  const [A, B, C, D, E] = [0.5, 0.86, 1.26, 1.48, 1.6];
  const hit = { x: CORD.x - 34, y: CORD.y - 22 };
  if (time < A) {
    const t = time / A;
    return { ...arc(t, HOME, hit, 54), turn: -16 + 34 * t, squash: -0.12 * (1 - t), done: false };
  }
  if (time < B) {
    const t = (time - A) / (B - A);
    return { ...arc(t, hit, { x: hit.x - 4, y: hit.y }, 34), turn: 18 - 30 * t, squash: Math.max(0, 0.22 - t * 0.9), done: false };
  }
  if (time < C) {
    const t = (time - B) / (C - B);
    const down = { x: HOME.x + 8, y: HOME.y };
    return { x: hit.x - 4 + (down.x - hit.x + 4) * t, y: hit.y + (down.y - hit.y) * t * t, turn: -12 - 8 * t, squash: -0.08 * t, done: false };
  }
  if (time < D) {
    const t = (time - C) / (D - C);
    return { ...arc(t, { x: HOME.x + 8, y: HOME.y }, HOME, 16), turn: -20 + 26 * t, squash: Math.max(0, 0.25 - t), done: false };
  }
  const t = Math.min(1, (time - D) / (E - D));
  return { x: HOME.x, y: HOME.y, turn: 6 * (1 - t), squash: 0.12 * Math.sin(t * Math.PI), done: t >= 1 };
}

/** A clean lob over the net. */
function clear(time: number): Pose & { done: boolean } {
  const [A, B] = [0.72, 0.9];
  if (time < A) {
    const t = time / A;
    return { ...arc(t, HOME, THERE, 130), turn: -18 + 32 * t, squash: -0.1 * (1 - t), done: false };
  }
  const t = Math.min(1, (time - A) / (B - A));
  return { x: THERE.x, y: THERE.y - 12 * Math.sin(t * Math.PI), turn: 14 * (1 - t), squash: Math.max(0, 0.24 - t * 0.6), done: t >= 1 };
}

/** The net runs away from you: a tall near post, a short far one. */
const NEAR = { x: 138, top: 108, foot: 228 };
const FAR = { x: 212, top: 84, foot: 192 };

/** The net as two paths: the taped cord, which sags and is pushed down by `give`, and the mesh under it. */
function net(give: number): { cord: string; mesh: string; strap: string } {
  const bend = { x: (NEAR.x + FAR.x) / 2, y: (NEAR.top + FAR.top) / 2 + 14 + give * 2.4 };
  const top = (t: number): [number, number] => [NEAR.x + (FAR.x - NEAR.x) * t, (1 - t) * (1 - t) * NEAR.top + 2 * t * (1 - t) * bend.y + t * t * FAR.top];
  const foot = (t: number): number => NEAR.foot + (FAR.foot - NEAR.foot) * t;
  let mesh = '';
  for (let i = 1; i < 12; i += 1) {
    const [x, y] = top(i / 12);
    mesh += `M${x.toFixed(1)} ${y.toFixed(1)}V${foot(i / 12).toFixed(1)}`;
  }
  for (let row = 1; row <= 9; row += 1) {
    mesh += Array.from({ length: 13 }, (_, i) => {
      const [x, y] = top(i / 12);
      return `${i ? 'L' : 'M'}${x.toFixed(1)} ${(y + (foot(i / 12) - y) * (row / 9)).toFixed(1)}`;
    }).join('');
  }
  const [mx, my] = top(0.5);
  return { cord: `M${NEAR.x} ${NEAR.top}Q${bend.x} ${bend.y.toFixed(1)} ${FAR.x} ${FAR.top}`, mesh, strap: `M${mx} ${my.toFixed(1)}V${foot(0.5)}` };
}

type State = 'ready' | 'flying' | 'failed' | 'sent';

export interface NetCordProps extends ComponentProps<'div'> {
  /** The message on its way. */
  message: string;
  /** Sends it. Resolve with true when it arrived and false when it did not. */
  onSend?: (attempt: number) => boolean;
  /** Text of the button before the first try. */
  send?: string;
  /** Text of the button after a failed try. */
  retry?: string;
  /** Said when it did not arrive. */
  failed?: string;
  /** Said when it arrived. */
  delivered?: string;
}

/** A message that fails to send is lobbed, clips the net, hops once on the cord and drops back on your side, waiting for a retry. */
export function NetCord({ message, onSend = (attempt) => attempt > 1, send = 'Send', retry = 'Retry', failed = 'Not sent', delivered = 'Delivered', className, ...props }: NetCordProps) {
  const [state, setState] = useState<State>('ready');
  const root = useRef<HTMLDivElement>(null);
  const ball = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const tape = useRef<SVGPathElement>(null);
  const mesh = useRef<SVGPathElement>(null);
  const strap = useRef<SVGPathElement>(null);
  const strapIn = useRef<SVGPathElement>(null);
  const calm = useReducedMotion();
  const sim = useRef({ time: 0, ok: false, tries: 0, hit: false, net: createSpring(0, { bounce: 0.82, duration: 260 }, 0.05) });

  const place = (pose: Pose): void => {
    const node = ball.current;
    if (!node) return;
    node.style.left = `${(pose.x / W) * 100}%`;
    node.style.top = `${(pose.y / H) * 100}%`;
    node.style.rotate = `${pose.turn}deg`;
    node.style.scale = `${1 + pose.squash * 0.6} ${1 - pose.squash}`;
  };

  const wake = useFrame(root, ({ delta, still }: Frame) => {
    const s = sim.current;
    if (state === 'flying') {
      s.time += delta;
      const pose = s.ok ? clear(s.time) : fault(s.time);
      place(pose);
      if (!s.ok && !s.hit && s.time >= 0.5) {
        s.hit = true;
        s.net.value = 15;
      }
      if (pose.done || still) setState(s.ok ? 'sent' : 'failed');
    }
    const give = s.net.step({ delta, still });
    const shape = net(give);
    cord.current?.setAttribute('d', shape.cord);
    tape.current?.setAttribute('d', shape.cord);
    mesh.current?.setAttribute('d', shape.mesh);
    strap.current?.setAttribute('d', shape.strap);
    strapIn.current?.setAttribute('d', shape.strap);
    return state === 'flying' || !s.net.resting;
  });
  useEffect(() => wake(), [wake, state]);

  const press = (): void => {
    if (state === 'flying') return;
    const s = sim.current;
    if (state === 'sent') {
      s.tries = 0;
      place(rest(HOME));
      setState('ready');
      return;
    }
    s.tries += 1;
    [s.ok, s.time, s.hit] = [onSend(s.tries), 0, false];
    if (calm) {
      place(rest(s.ok ? THERE : HOME));
      setState(s.ok ? 'sent' : 'failed');
    } else setState('flying');
  };

  const still = net(0);
  const note = state === 'failed' ? failed : state === 'sent' ? delivered : '';
  return (
    <>
      <Style name="net-cord">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-net-cord', className)} data-state={state}>
        <div className="sp-net-cord-court">
          <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
            {/* The court: the base line under you, and the lines running to the far side. */}
            <path d={`M16 ${H - 2}H304M${NEAR.x} ${NEAR.foot}L${FAR.x} ${FAR.foot}M58 ${H - 2}L96 ${FAR.foot + 6}H290L272 ${H - 2}`} fill="none" stroke="var(--sp-line)" strokeWidth="2" strokeLinejoin="round" />
            <path ref={mesh} d={still.mesh} fill="none" stroke="var(--sp-edge)" strokeWidth="1" />
            <path d={`M${FAR.x} ${FAR.top - 6}V${FAR.foot}`} stroke="var(--sp-ink)" strokeWidth="4" strokeLinecap="round" />
            {/* A white tape with a dark edge: the cord along the top, and the strap that holds its middle down. */}
            <path ref={strap} d={still.strap} stroke="var(--sp-ink)" strokeWidth="7" />
            <path ref={strapIn} d={still.strap} stroke="var(--sp-card)" strokeWidth="3.5" />
            <path ref={cord} d={still.cord} fill="none" stroke="var(--sp-ink)" strokeWidth="10" strokeLinecap="round" />
            <path ref={tape} d={still.cord} fill="none" stroke="var(--sp-card)" strokeWidth="5.5" strokeLinecap="round" />
            <path d={`M${NEAR.x} ${NEAR.top - 7}V${NEAR.foot}`} stroke="var(--sp-ink)" strokeWidth="7" strokeLinecap="round" />
            <circle cx={NEAR.x} cy={NEAR.top - 8} r="5.5" fill="var(--sp-ink)" />
          </svg>
          {/* lint-ok: physical - a court has two ends, and you serve from this one */}
          <div ref={ball} className="sp-net-cord-ball" style={{ left: `${(HOME.x / W) * 100}%`, top: `${(HOME.y / H) * 100}%` }}>
            <span className="sp-net-cord-bubble" dir="auto">
              {message}
            </span>
          </div>
        </div>
        <div className="sp-net-cord-foot">
          <span className="sp-net-cord-note" role="status">
            {note}
          </span>
          <button type="button" className="sp-net-cord-button" aria-disabled={state === 'flying'} onClick={press}>
            {state === 'failed' ? retry : state === 'sent' ? 'Send another' : send}
          </button>
        </div>
      </div>
    </>
  );
}
