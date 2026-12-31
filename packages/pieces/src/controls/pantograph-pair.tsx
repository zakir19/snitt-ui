'use client';

import { useId, useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-pantograph-pair';
/** Where the linkage is screwed to the board. */
const [OX, OY] = [44, 42];
const [WIDE, HIGH] = [288, 252];
// Diamonds in the linkage and the length of one bar. Four of them reach the furthest corner.
const [CELLS, BAR] = [4, 39];

/** The two zigzags of bars from the screw to the corner, and every joint. `sway` bows the arm sideways. */
function linkage(x: number, y: number, sway: number): [string, string] {
  const [dx, dy] = [x - OX, y - OY];
  const reach = Math.hypot(dx, dy) || 1;
  const step = Math.min(reach / CELLS, BAR * 1.96);
  const spread = Math.sqrt(BAR * BAR - (step / 2) ** 2);
  const point = (along: number, out: number): string => {
    const side = out * spread + Math.sin((along / CELLS) * Math.PI) * sway;
    return `${(OX + (dx * along) / CELLS - (dy / reach) * side).toFixed(1)} ${(OY + (dy * along) / CELLS + (dx / reach) * side).toFixed(1)}`;
  };
  const zigzag = (way: number): string => Array.from({ length: CELLS }, (_, cell) => `L${point(cell + 0.5, way * (cell % 2 ? -1 : 1))}L${point(cell + 1, 0)}`).join('');
  const joints = Array.from({ length: CELLS }, (_, cell) => [point(cell, 0), point(cell + 0.5, 1), point(cell + 0.5, -1)]).flat();
  return [`M${point(0, 0)}${zigzag(1)}M${point(0, 0)}${zigzag(-1)}`, joints.map((at) => `M${at}h0`).join('')];
}

// lint-ok: physical - a drawing board measures from its top left corner in every language
const css = `
${me}{display:grid;gap:10px;width:${WIDE}px}
${me}-board{position:relative;height:${HIGH}px;border-radius:12px;background:var(--sp-card);direction:ltr}
${me} svg{overflow:visible;pointer-events:none}
${me}-grip{position:absolute;left:-22px;top:-22px;width:44px;height:44px;border-radius:50%;translate:var(--x) var(--y);cursor:grab;touch-action:none}
${me}-grip:active{cursor:grabbing}
${me}-knob{translate:var(--x) var(--y)}
${me}-guide{transition:opacity 220ms}
${me}-pin{transition:translate var(--sp-loose),rotate var(--sp-loose)}
${me}-shade{opacity:0;transition:opacity 200ms}
${me}[data-free] ${me}-guide{opacity:0}
${me}[data-free] ${me}-pin{translate:13px -22px;rotate:38deg}
${me}[data-free] ${me}-shade{opacity:.18}
${me}-fields{display:flex;align-items:end;justify-content:space-between;gap:8px}
${me}-field{display:grid;gap:2px;font-size:13px;color:var(--sp-quiet)}
${me}-field span{display:flex;align-items:baseline;gap:4px;border-bottom:1.5px solid var(--sp-edge);color:var(--sp-ink)}
${me}-field input{width:64px;min-height:36px;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;appearance:textfield;-moz-appearance:textfield}
${me}-field input::-webkit-inner-spin-button{appearance:none}
${me}-lock{min-height:44px;padding-inline:12px;border:1.5px solid var(--sp-edge);border-radius:10px;font-size:14px;font-weight:600;transition:scale var(--sp-press),background-color 160ms,color 160ms}
${me}-lock:active{scale:.95}
${me}-lock[aria-pressed=true]{border-color:var(--sp-ink);background:var(--sp-ink);color:var(--sp-paper)}
@media (prefers-reduced-motion:reduce){${me}-pin,${me}-guide,${me}-shade,${me}-lock{transition:none}}
@media (forced-colors:active){${me}-bars{stroke:CanvasText}${me}-core{stroke:Canvas}${me}-sheet{stroke:CanvasText}${me}-lock[aria-pressed=true]{border-width:4px}}
`;

export interface PantographPairProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Size at the start. */
  defaultValue?: { width: number; height: number };
  /** Unit after both numbers. */
  unit?: string;
  /** Largest width the board takes. Height goes to five sixths of it. */
  max?: number;
  /** Called with the new size. */
  onValueChange?: (size: { width: number; height: number }) => void;
  /** Names of the two numbers, the lock and the corner that can be dragged. */
  labels?: { width: string; height: string; lock: string; corner: string };
}

/**
 * Width and height joined by a pantograph. With the ratio pinned, changing one
 * pushes the other along. Pull the pin and the arm swings free.
 */
export function PantographPair({ defaultValue = { width: 60, height: 40 }, unit = 'cm', max = 120, onValueChange, labels = { width: 'Width', height: 'Height', lock: 'Keep ratio', corner: 'Drag the corner' }, className, ...props }: PantographPairProps) {
  const [size, setSize] = useState(defaultValue);
  const [ratio, setRatio] = useState<number | null>(defaultValue.width / defaultValue.height);
  const limits = { width: max, height: Math.round((max * 5) / 6) };
  const scale = 232 / max;
  const corner = [OX + size.width * scale, OY + size.height * scale] as const;
  const root = useRef<HTMLDivElement>(null);
  const [springs] = useState(() => ({
    x: createSpring(corner[0], { bounce: 0.22, duration: 420 }, 0.05),
    y: createSpring(corner[1], { bounce: 0.22, duration: 420 }, 0.05),
    sway: createSpring(0, { bounce: 0.75, duration: 520 }, 0.05),
  }));
  const [start] = useState(() => linkage(corner[0], corner[1], 0));
  const id = useId();

  const wake = useFrame(root, (frame) => {
    const board = root.current?.querySelector<HTMLElement>(`${me}-board`);
    if (!board) return;
    springs.x.target = Number(board.dataset.x);
    springs.y.target = Number(board.dataset.y);
    const [x, y] = [springs.x.step(frame), springs.y.step(frame)];
    const [bars, joints] = linkage(x, y, springs.sway.step(frame));
    board.querySelectorAll(`${me}-bars,${me}-core`).forEach((path) => path.setAttribute('d', bars));
    board.querySelector(`${me}-joints`)?.setAttribute('d', joints);
    board.querySelector(`${me}-sheet`)?.setAttribute('d', `M${OX} ${OY}H${x.toFixed(1)}V${y.toFixed(1)}H${OX}Z`);
    board.querySelector(`${me}-dims`)?.setAttribute('d', `M${OX} ${OY - 26}H${x.toFixed(1)}m0-5v10M${OX} ${OY - 31}v10M${OX - 26} ${OY}V${y.toFixed(1)}m-5 0h10M${OX - 31} ${OY}h10`);
    board.querySelector<SVGGElement>(`${me}-knob`)?.style.setProperty('--x', `${x.toFixed(1)}px`);
    board.querySelector<SVGGElement>(`${me}-knob`)?.style.setProperty('--y', `${y.toFixed(1)}px`);
    return !springs.x.resting || !springs.y.resting || !springs.sway.resting;
  });

  const apply = (next: { width: number; height: number }): void => {
    setSize(next);
    onValueChange?.(next);
    wake();
  };

  /** One side was asked for. With the ratio kept, the other follows, and neither leaves the board. */
  const ask = (side: 'width' | 'height', raw: number): void => {
    const value = Math.min(limits[side], Math.max(1, Math.round(raw)));
    if (!ratio) return apply({ ...size, [side]: value });
    const width = Math.min(side === 'width' ? value : value * ratio, limits.width, limits.height * ratio);
    apply({ width: Math.max(1, Math.round(width)), height: Math.max(1, Math.round(width / ratio)) });
  };

  const drag = (event: PointerEvent<HTMLElement>): void => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const box = event.currentTarget.parentElement!.getBoundingClientRect();
    const [width, height] = [(event.clientX - box.left - OX) / scale, (event.clientY - box.top - OY) / scale];
    // On a kept ratio the corner can only run along its diagonal, so take the nearest point on it.
    if (ratio) return ask('width', (ratio * (width * ratio + height)) / (ratio * ratio + 1));
    apply({ width: Math.round(Math.min(limits.width, Math.max(10, width))), height: Math.round(Math.min(limits.height, Math.max(10, height))) });
  };

  const nudge = (event: KeyboardEvent): void => {
    const [side, by] = { ArrowRight: ['width', 1], ArrowLeft: ['width', -1], ArrowDown: ['height', 1], ArrowUp: ['height', -1] }[event.key] ?? [];
    if (!side) return;
    event.preventDefault();
    ask(side as 'width' | 'height', size[side as 'width' | 'height'] + (by as number) * (event.shiftKey ? 10 : 1));
  };

  return (
    <>
      <Style name="pantograph-pair">{css}</Style>
      <div {...props} ref={root} data-free={!ratio || undefined} className={classes('sp sp-pantograph-pair', className)}>
        <div className="sp-pantograph-pair-board" data-x={corner[0]} data-y={corner[1]}>
          <svg viewBox={`0 0 ${WIDE} ${HIGH}`} width={WIDE} height={HIGH} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path className="sp-pantograph-pair-sheet" d={`M${OX} ${OY}H${corner[0]}V${corner[1]}H${OX}Z`} fill="var(--sp-tone-soft)" stroke="var(--sp-tone)" strokeWidth="1.5" />
            <path className="sp-pantograph-pair-dims" d={`M${OX} ${OY - 26}H${corner[0]}m0-5v10M${OX} ${OY - 31}v10M${OX - 26} ${OY}V${corner[1]}m-5 0h10M${OX - 31} ${OY}h10`} stroke="var(--sp-quiet)" strokeWidth="1.5" />
            {ratio && <path className="sp-pantograph-pair-guide" d={`M${OX} ${OY}l${Math.min(232, 196 * ratio)} ${Math.min(232 / ratio, 196)}`} stroke="var(--sp-tone)" strokeWidth="1.5" strokeDasharray="2 6" />}
            <path className="sp-pantograph-pair-bars" d={start[0]} stroke="var(--sp-ink)" strokeWidth="8" />
            <path className="sp-pantograph-pair-core" d={start[0]} stroke="var(--sp-soft)" strokeWidth="4" />
            <path className="sp-pantograph-pair-joints" d={start[1]} stroke="var(--sp-ink)" strokeWidth="7" />
            <circle cx={OX} cy={OY} r="9" fill="var(--sp-ink)" />
            <path d={`M${OX - 4} ${OY - 4}l8 8`} stroke="var(--sp-paper)" strokeWidth="2" />
            <g className="sp-pantograph-pair-knob" style={vars({ '--x': `${corner[0]}px`, '--y': `${corner[1]}px` })}>
              <circle r="11" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="3" />
              <ellipse className="sp-pantograph-pair-shade" rx="7" ry="4" fill="var(--sp-ink)" />
              <circle r="3" fill="var(--sp-ink)" />
              <g className="sp-pantograph-pair-pin">
                <path d="M0 0V-13" stroke="var(--sp-ink)" strokeWidth="2.5" />
                <circle cy="-18" r="7.500" fill="var(--sp-tone)" />
                <circle cx="-2" cy="-20" r="2" fill="#fff" opacity=".6" />
              </g>
            </g>
          </svg>
          <button type="button" className="sp-pantograph-pair-grip" aria-label={`${labels.corner}, ${size.width} by ${size.height} ${unit}`} data-grab style={vars({ '--x': `${corner[0]}px`, '--y': `${corner[1]}px` })} onPointerDown={(event) => event.currentTarget.setPointerCapture(event.pointerId)} onPointerMove={drag} onKeyDown={nudge} />
        </div>
        <div className="sp-pantograph-pair-fields">
          {(['width', 'height'] as const).map((side) => (
            <label key={side} className="sp-pantograph-pair-field" htmlFor={`${id}${side}`}>
              {labels[side]}
              <span>
                <input id={`${id}${side}`} type="number" min={1} max={limits[side]} value={size[side]} onChange={(event) => event.target.value && ask(side, Number(event.target.value))} />
                {unit}
              </span>
            </label>
          ))}
          <button
            type="button"
            className="sp-pantograph-pair-lock"
            aria-pressed={ratio !== null}
            onClick={() => {
              setRatio(ratio ? null : size.width / size.height);
              springs.sway.speed += ratio ? 420 : -160;
              wake();
            }}
          >
            {labels.lock}
          </button>
        </div>
      </div>
    </>
  );
}
