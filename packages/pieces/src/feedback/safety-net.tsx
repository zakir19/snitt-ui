'use client';

import { useEffect, useEffectEvent, useId, useRef, useState, type ComponentProps } from 'react';
import { useFrame, useReducedMotion, useSize, type Frame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const ROW = 52;
const PITCH = 60;
/** How far the empty net hangs, and how far the row has pushed it at the start and at the end of its time. */
const SLACK = 12;
const FIRM = 30;
const WORN = 86;
const GRAVITY = 2600;
/** How narrow the row gets while it lies in the net. */
const SMALL = 0.8;

const css = `
.sp-safety-net{position:relative;width:min(100%,340px)}
.sp-safety-net-list{position:relative}
.sp-safety-net-row{position:absolute;inset-inline:0;top:0;height:${ROW}px;z-index:1;display:flex;align-items:center;gap:12px;padding-inline:16px 8px;border-radius:12px;background:var(--sp-card);border:1px solid var(--sp-line);transform-origin:50% 100%;transition:translate var(--sp-move)}
/* The row on its way down or up passes behind the rows that stay, so no two lines of text ever cross. */
.sp-safety-net-row[data-out]{z-index:0;transition:none;border-color:var(--sp-edge)}
.sp-safety-net-name{flex:1;min-width:0;line-height:1.25;font-weight:600;font-size:15px}
.sp-safety-net-name small{display:block;font-weight:400;font-size:13px;color:var(--sp-quiet)}
.sp-safety-net-name span,.sp-safety-net-name small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-safety-net-action{min-height:36px;min-width:72px;padding:0 12px;border-radius:8px;font-size:14px;font-weight:600;background:var(--sp-soft);font-variant-numeric:tabular-nums;transition:scale var(--sp-press)}
.sp-safety-net-action:active{scale:.94}
.sp-safety-net-row[data-out] .sp-safety-net-action{background:var(--sp-ink);color:var(--sp-paper)}
.sp-safety-net-rig{display:block;width:100%;overflow:visible;pointer-events:none}
.sp-safety-net-cord{fill:none;stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-safety-net-mesh{fill:none;stroke:var(--sp-edge);stroke-width:1.25}
.sp-safety-net-again{display:block;margin:0 auto;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-soft);font-weight:600}
@media (prefers-reduced-motion:reduce){.sp-safety-net-row,.sp-safety-net-action{transition:none}}
@media (forced-colors:active){.sp-safety-net-cord,.sp-safety-net-mesh{stroke:CanvasText}}
`;

/** The net between two posts: flat where the row lies on it, hanging freely when it is empty. */
function weave(width: number, top: number, depth: number, held: number): { cords: string; mesh: string } {
  // Before it is measured there is nothing to hang it between.
  if (width <= 12) return { cords: '', mesh: '' };
  const [from, to] = [6, width - 6];
  const edge = (width * (1 - SMALL)) / 2 + 6;
  const points = 24;
  const at = (i: number, layer: number): [number, number] => {
    const x = from + ((to - from) * i) / points;
    const hang = Math.sin((Math.PI * i) / points);
    const flat = Math.min(1, Math.min(x - from, to - x) / (edge - from)) ** 0.8;
    const shape = hang + (flat - hang) * held;
    return [x, top + layer * 5 + (depth + layer * 8) * shape];
  };
  const point = (i: number, layer: number): string => at(i, layer).map((n) => n.toFixed(1)).join(' ');
  const cord = (layer: number): string => Array.from({ length: points + 1 }, (_, i) => `${i ? 'L' : 'M'}${point(i, layer)}`).join('');
  let mesh = cord(1) + cord(2);
  for (let i = 0; i < points; i += 2) mesh += `M${point(i, 0)}L${point(i + 1, 2)}L${point(i + 2, 0)}`;
  return { cords: cord(0), mesh };
}

export interface SafetyNetItem {
  id: string;
  title: string;
  detail: string;
}

export interface SafetyNetProps extends ComponentProps<'div'> {
  /** The rows of the list. */
  items: readonly SafetyNetItem[];
  /** How long a deleted row can be brought back, in seconds. */
  seconds?: number;
  /** Called when the time has run out and the row is gone for good. */
  onGone?: (id: string) => void;
  /** Text of the button on a row. */
  remove?: string;
  /** Text of the button on a row in the net. */
  undo?: string;
}

type Phase = 'falling' | 'back' | 'lost';

/** Delete a row and it drops into a net under the list. The net sags lower as the time to undo runs out, and undo flicks the row back up. */
export function SafetyNet({ items, seconds = 7, onGone, remove = 'Delete', undo = 'Undo', className, ...props }: SafetyNetProps) {
  const [gone, setGone] = useState<readonly string[]>([]);
  const [out, setOut] = useState<{ id: string; phase: Phase } | null>(null);
  const [left, setLeft] = useState(seconds);
  const [said, setSaid] = useState('');
  const root = useRef<HTMLDivElement>(null);
  const cord = useRef<SVGPathElement>(null);
  const mesh = useRef<SVGPathElement>(null);
  const nodes = useRef(new Map<string, HTMLDivElement>());
  const clip = useId();
  const calm = useReducedMotion();
  const { width } = useSize(root, { width: 340, height: 300 });
  const sim = useRef({ y: ROW, speed: 0, age: 0, net: createSpring(SLACK, { bounce: 0.75, duration: 420 }, 0.05), back: createSpring(0, 'loose', 0.2) });

  const rows = items.filter((item) => !gone.includes(item.id));
  // A lost row no longer takes a place in the list, and neither does one in the net.
  const standing = rows.filter((item) => item.id !== out?.id || out.phase === 'back');
  const listHeight = Math.max(1, rows.length) * PITCH - 8;
  /** Where the posts hold the net, counted from the top of the list. */
  const top = listHeight + 18;

  const finish = (id: string): void => {
    setGone((old) => [...old, id]);
    setOut(null);
    onGone?.(id);
  };

  const draw = ({ delta, still }: Frame): boolean => {
    const s = sim.current;
    const node = out && nodes.current.get(out.id);
    let held = 0;
    if (out && node) {
      let scale = SMALL;
      if (out.phase === 'back') {
        const slot = rows.findIndex((item) => item.id === out.id) * PITCH + ROW;
        s.back.target = slot;
        s.y = s.back.step({ delta, still });
        scale = SMALL + (1 - SMALL) * Math.min(1, Math.max(0, (top + FIRM - s.y) / (top + FIRM - slot)));
        if (s.back.resting) setOut(null);
      } else if (out.phase === 'lost') {
        s.speed += GRAVITY * delta;
        s.y += s.speed * delta;
        node.style.opacity = String(Math.max(0, 1 - (s.y - top - WORN) / 60));
        if (s.y > top + WORN + 60 || still) finish(out.id);
      } else {
        s.age += delta;
        const sag = FIRM + (WORN - FIRM) * Math.min(1, s.age / seconds) ** 1.4;
        // Small steps, so the net stays stable however long the frame took.
        for (let step = 0; step < 4; step += 1) {
          const dip = s.y - top - SLACK;
          const push = dip > 0 ? (GRAVITY / (sag - SLACK)) * dip * (1 + (dip / 90) ** 2) + s.speed * 6 : 0;
          s.speed += (GRAVITY - push) * (delta / 4);
          s.y += s.speed * (delta / 4);
        }
        if (still) [s.y, s.speed] = [top + sag, 0];
        const remaining = Math.ceil(seconds - s.age);
        if (remaining !== left && remaining > 0) setLeft(remaining);
        if (s.age >= seconds && !still) setOut({ ...out, phase: 'lost' });
      }
      node.style.translate = `0 ${(s.y - ROW).toFixed(1)}px`;
      node.style.scale = String(scale);
    }
    const touching = out?.phase === 'falling' && s.y - top > SLACK;
    if (touching) {
      s.net.set(s.y - top);
      s.net.speed = s.speed;
      held = Math.min(1, (s.y - top) / 26);
    } else {
      s.net.target = SLACK;
      s.net.step({ delta, still });
    }
    const paths = weave(width, top, s.net.value, held);
    cord.current?.setAttribute('d', paths.cords);
    mesh.current?.setAttribute('d', paths.mesh);
    return !!out || !s.net.resting;
  };
  const wake = useFrame(root, draw);
  useEffect(() => wake(), [wake, out, width, top]);

  const expire = useEffectEvent(finish);
  // Without frames the time still runs out, and the number on the button still counts down.
  useEffect(() => {
    if (!calm || out?.phase !== 'falling') return;
    const timer = setTimeout(() => (left > 1 ? setLeft(left - 1) : expire(out.id)), 1000);
    return () => clearTimeout(timer);
  }, [calm, out, left]);

  const press = (id: string, title: string): void => {
    const s = sim.current;
    if (out?.id === id) {
      if (out.phase !== 'falling') return;
      // The net flicks: it snaps up past its posts and throws the row home.
      s.back.set(s.y);
      s.back.speed = -900;
      s.net.speed = -700;
      setOut({ id, phase: 'back' });
      setSaid(`${title} is back`);
      return;
    }
    if (out && out.phase !== 'back') finish(out.id);
    const slot = standing.findIndex((item) => item.id === id);
    [s.y, s.speed, s.age] = [slot * PITCH + ROW, 0, 0];
    setLeft(seconds);
    setOut({ id, phase: 'falling' });
    setSaid(`${title} deleted. ${undo} within ${seconds} seconds.`);
  };

  const paths = weave(width, top, SLACK, 0);
  const height = listHeight + 18 + WORN + 30;
  return (
    <>
      <Style name="safety-net">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-safety-net', className)} style={{ height, ...props.style }}>
        <svg className="sp-safety-net-rig" height={height} style={{ position: 'absolute', top: 0 }} aria-hidden="true">
          <path ref={mesh} className="sp-safety-net-mesh" d={paths.mesh} />
          <path ref={cord} className="sp-safety-net-cord" d={paths.cords} />
          {[0, width - 10].map((x) => (
            <g key={x} transform={`translate(${x} ${top - 8})`}>
              <clipPath id={`${clip}${x === 0 ? 'a' : 'b'}`}>
                <rect width="10" height={height - top + 8} rx="5" />
              </clipPath>
              <g clipPath={`url(#${clip}${x === 0 ? 'a' : 'b'})`}>
                <rect width="10" height={height - top + 8} fill="var(--sp-card)" />
                {Array.from({ length: 10 }, (_, i) => (
                  <path key={i} d={`M0 ${i * 18}l10 -6v9l-10 6z`} fill="var(--sp-tone)" />
                ))}
              </g>
              <rect x=".5" y=".5" width="9" height={height - top + 7} rx="4.5" fill="none" stroke="var(--sp-edge)" />
              <circle cx="5" cy="0" r="6" fill="var(--sp-ink)" />
            </g>
          ))}
        </svg>
        <div className="sp-safety-net-list">
          {rows.map((item) => {
            const moving = out?.id === item.id;
            const slot = standing.indexOf(item);
            return (
              <div
                key={item.id}
                ref={(node) => {
                  if (!node) return;
                  nodes.current.set(item.id, node);
                  return () => void nodes.current.delete(item.id);
                }}
                className="sp-safety-net-row"
                data-out={moving || undefined}
                style={moving ? undefined : { translate: `0 ${slot * PITCH}px`, scale: '1', opacity: 1 }}
              >
                <span className="sp-safety-net-name">
                  <span>{item.title}</span>
                  <small>{item.detail}</small>
                </span>
                <button type="button" className="sp-safety-net-action" onClick={() => press(item.id, item.title)} aria-label={`${moving && out.phase === 'falling' ? undo : remove} ${item.title}`}>
                  {moving && out.phase === 'falling' ? `${undo} ${left}` : remove}
                </button>
              </div>
            );
          })}
          {!rows.length && (
            <button type="button" className="sp-safety-net-again" onClick={() => setGone([])}>
              Restore the list
            </button>
          )}
        </div>
        <span role="status" className="sp-sr">
          {said}
        </span>
      </div>
    </>
  );
}
