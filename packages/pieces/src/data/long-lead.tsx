'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - the walk goes one way, left to right
const css = `
.sp-long-lead{display:grid;gap:8px;width:min(100%,340px);color:var(--sp-ink)}
.sp-long-lead svg{width:100%;height:auto;overflow:visible;direction:ltr}
.sp-long-lead-ground{stroke:var(--sp-ink);stroke-width:2;stroke-linecap:round}
.sp-long-lead-rope{fill:none;stroke:var(--sp-tone);stroke-width:3;stroke-linecap:round}
.sp-long-lead-hand{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-long-lead-post{stroke:var(--sp-edge);stroke-width:2;fill:none;stroke-linecap:round}
.sp-long-lead-gate{transition:translate var(--sp-loose),opacity 200ms}
.sp-long-lead-gate[data-open]{translate:0 -58px;opacity:.4}
.sp-long-lead-bar{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-long-lead-stripe{fill:var(--sp-bad)}
.sp-long-lead-sign{font-size:12px;font-weight:650;fill:var(--sp-ink);text-anchor:middle}
.sp-long-lead-ask{font-size:12px;fill:var(--sp-quiet);text-anchor:middle;transition:opacity 200ms}
.sp-long-lead-fur{fill:var(--sp-ink)}
.sp-long-lead-leg{stroke:var(--sp-ink);stroke-width:5;stroke-linecap:round}
.sp-long-lead-eye{fill:var(--sp-paper)}
.sp-long-lead-collar{fill:none;stroke:var(--sp-tone);stroke-width:4}
.sp-long-lead label{display:grid;gap:2px;font-size:14px;font-weight:600}
.sp-long-lead input{width:100%;min-height:36px;accent-color:var(--sp-tone);cursor:pointer}
.sp-long-lead-say{margin:0;font-size:13px;line-height:1.5;color:var(--sp-quiet);min-height:3em}
@media (prefers-reduced-motion:reduce){.sp-long-lead-arm,.sp-long-lead-ask{transition:none}}
@media (forced-colors:active){.sp-long-lead-rope,.sp-long-lead-collar{stroke:Highlight}.sp-long-lead-fur{fill:CanvasText}.sp-long-lead-leg{stroke:CanvasText}}
`;

export interface LongLeadProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** The steps the agent has to ask about first, in the order it meets them. Up to three. */
  gates?: readonly string[];
  /** Name of the setting. */
  label?: string;
  /** How many gates it may pass without asking, to begin with. */
  defaultValue?: number;
  /** Called with the new setting. */
  onValueChange?: (value: number) => void;
}

const HAND = { x: 30, y: 46 };
const GROUND = 160;
const AT = [130, 204, 278];
const END = 330;
/** How much bigger the walker is than it is drawn. */
const BIG = 1.3;

/** Where the walk ends for a setting: just short of the first gate it has to ask at. */
const stop = (value: number, gates: number): number => (value < gates ? (AT[value] ?? END) - 42 : END - 30);
const reach = (x: number): number => Math.hypot(x - HAND.x, GROUND - 42 - HAND.y);

/** The rope from the hand to the collar: straight when taut, hanging lower the more there is to spare. */
function rope(neck: { x: number; y: number }, length: number): string {
  const span = Math.hypot(neck.x - HAND.x, neck.y - HAND.y);
  // A parabola that much longer than the straight line sags about this far.
  const sag = Math.sqrt(Math.max(0, (3 * span * (length - span)) / 8));
  const low = Math.min(GROUND * 2 - (HAND.y + neck.y) / 2, (HAND.y + neck.y) / 2 + sag * 2);
  return `M${HAND.x} ${HAND.y}Q${((HAND.x + neck.x) / 2).toFixed(1)} ${low.toFixed(1)} ${neck.x.toFixed(1)} ${neck.y.toFixed(1)}`;
}

/** An autonomy setting as a dog lead. The longer you make it, the more gates the agent wanders past, and at the first closed one the lead pulls taut. */
export function LongLead({ gates = ['Email', 'Refund', 'Delete'], label = 'May do without asking', defaultValue = 1, onValueChange, className, ...props }: LongLeadProps) {
  const names = gates.slice(0, AT.length);
  const [value, setValue] = useState(Math.min(defaultValue, names.length));
  const root = useRef<HTMLDivElement>(null);
  const dog = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const tail = useRef<SVGPathElement>(null);
  const legs = useRef<(SVGPathElement | null)[]>([]);
  const line = useRef<SVGPathElement>(null);
  const walk = useRef({ spring: createSpring(stop(value, names.length), { bounce: 0, duration: 1100 }, 0.05), length: createSpring(reach(stop(value, names.length)), 'loose', 0.05), facing: 1, stride: 0 });

  useFrame(root, ({ delta, time, still }) => {
    const state = walk.current;
    const limit = stop(value, names.length);
    // Every few seconds it drifts back to sniff, then lunges to the end of the lead again.
    const beat = time % 4.2;
    state.spring.target = still || beat > 2 ? limit : limit - 46;
    state.length.target = reach(limit);
    const length = state.length.step({ delta, still });
    const before = state.spring.value;
    // It cannot go further than the lead lets it.
    const x = Math.min(state.spring.step({ delta, still }), limit + 3);
    const speed = delta ? (x - before) / delta : 0;
    if (Math.abs(speed) > 6) state.facing = Math.sign(speed);
    else if (!still && beat > 3) state.facing = 1;
    state.stride += Math.abs(x - before) * 0.16;
    // Straining against a taut lead: the front comes up and it trembles.
    const taut = !still && x > limit - 1.5 && reach(x) >= length - 1.5;
    dog.current?.setAttribute('transform', `translate(${(x + (taut ? Math.sin(time * 34) * 0.7 : 0)).toFixed(1)} ${GROUND})`);
    body.current?.setAttribute('transform', `scale(${state.facing * BIG} ${BIG}) rotate(${taut ? -7 : 0} -12 -8)`);
    tail.current?.setAttribute('transform', `rotate(${still ? 0 : (Math.sin(time * (taut ? 16 : 7)) * 22).toFixed(1)} -17 -26)`);
    legs.current.forEach((leg, index) => {
      const swing = Math.abs(speed) > 4 ? Math.sin(state.stride + (index % 3 ? Math.PI : 0)) * 26 : 0;
      leg?.setAttribute('transform', `rotate(${swing.toFixed(1)} ${leg.dataset.hip} -16)`);
    });
    line.current?.setAttribute('d', rope({ x: x + 12 * state.facing, y: GROUND - 36 - (taut ? 5 : 0) }, length));
  });

  const asks = names[value];
  const first = stop(value, names.length);
  return (
    <>
      <Style name="long-lead">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-long-lead', className)}>
        <svg viewBox="0 0 340 184" aria-hidden="true">
          <path className="sp-long-lead-ground" d={`M4 ${GROUND + 1}H336`} />
          {names.map((name, index) => {
            const x = AT[index] ?? END;
            const open = index < value;
            return (
              <g key={name}>
                {/* A gate that drops across the way while it has to ask, and is drawn up once it may pass. */}
                <path className="sp-long-lead-post" d={`M${x - 7} ${GROUND}V${GROUND - 124}H${x + 7}V${GROUND}`} />
                <g className="sp-long-lead-gate" data-open={open || undefined}>
                  <rect className="sp-long-lead-bar" x={x - 5} y={GROUND - 62} width="10" height="61" rx="3" />
                  <path className="sp-long-lead-stripe" d={[52, 34, 16].map((up) => `M${x - 4} ${GROUND - up}l8-6v9l-8 6z`).join('')} />
                </g>
                <text className="sp-long-lead-sign" x={x} y={GROUND + 17}>
                  {name}
                </text>
                <text className="sp-long-lead-ask" x={x} y={GROUND - 132} opacity={index === value ? 1 : 0}>
                  Asks you
                </text>
              </g>
            );
          })}
          <path ref={line} className="sp-long-lead-rope" d={rope({ x: first + 12, y: GROUND - 36 }, reach(first))} />
          <g ref={dog} transform={`translate(${first} ${GROUND})`}>
            <g ref={body} transform={`scale(${BIG})`}>
              {[-13, -7, 6, 12].map((hip, index) => (
                <path key={hip} data-hip={hip} ref={(element) => void (legs.current[index] = element)} className="sp-long-lead-leg" d={`M${hip} -16V-2`} />
              ))}
              <path ref={tail} className="sp-long-lead-leg" d="M-17-26q-8-3-8-13" fill="none" />
              <rect className="sp-long-lead-fur" x="-20" y="-31" width="36" height="19" rx="9.500" />
              <path className="sp-long-lead-fur" d="M4-28 9-44a9 9 0 0 1 17 3l1 2h6a4 4 0 0 1 0 9l-11 2-8 8Z" />
              <path className="sp-long-lead-fur" d="M10-46q-8 0-7 15l8-6Z" stroke="var(--sp-paper)" strokeWidth="1.500" />
              <circle className="sp-long-lead-eye" cx="20" cy="-40" r="1.800" />
              <path className="sp-long-lead-collar" d="M7-31l11 7" />
            </g>
          </g>
          {/* Your hand on the loop of the lead. */}
          <path className="sp-long-lead-hand" d={`M0 ${HAND.y - 14}H14q6 0 12 5l10 7q3 4-2 6l-9-4v8q0 8-8 8H0Z`} />
          <circle cx={HAND.x} cy={HAND.y} r="4" className="sp-long-lead-hand" />
        </svg>
        <label>
          {label}
          <input
            type="range"
            data-grab=""
            min="0"
            max={names.length}
            step="1"
            value={value}
            aria-valuetext={asks ? `Asks before ${asks.toLowerCase()}` : 'Never asks'}
            onChange={(event) => {
              const next = Number(event.target.value);
              setValue(next);
              onValueChange?.(next);
            }}
          />
        </label>
        <p className="sp-long-lead-say" role="status">
          {asks ? `${value ? `Past ${names.slice(0, value).join(' and ').toLowerCase()} on its own. ` : ''}Asks you before ${asks.toLowerCase()}.` : 'Never asks. Nothing on the way stops it.'}
        </p>
      </div>
    </>
  );
}
