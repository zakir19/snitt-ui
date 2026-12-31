'use client';

import { useId, useState, type ComponentProps } from 'react';
import { useTween } from '../kit/chart.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - a road seen head on has a left and a right verge in every language
const css = `
.sp-looming-parcel{display:grid;gap:10px;width:min(100%,320px);color:var(--sp-ink)}
.sp-looming-parcel svg{width:100%;height:auto;border-radius:14px;background:var(--sp-card);direction:ltr}
.sp-looming-parcel-land{fill:var(--sp-soft)}
.sp-looming-parcel-road{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2}
.sp-looming-parcel-line{stroke:var(--sp-ink);stroke-width:2;fill:none;stroke-linejoin:round;stroke-linecap:round}
.sp-looming-parcel-dash{fill:var(--sp-edge)}
.sp-looming-parcel-house{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.5;stroke-linejoin:round}
.sp-looming-parcel-post{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:2;vector-effect:non-scaling-stroke;transition:fill 200ms}
.sp-looming-parcel-post[data-passed]{fill:var(--sp-tone)}
.sp-looming-parcel-stake{stroke:var(--sp-ink);stroke-width:3;vector-effect:non-scaling-stroke}
.sp-looming-parcel-shadow{fill:light-dark(oklch(.25 .04 260/.22),oklch(0 0 0/.6))}
.sp-looming-parcel-box{stroke:oklch(.3 .05 60);stroke-width:1.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.sp-looming-parcel-label{fill:#fff;stroke:oklch(.3 .05 60);stroke-width:1}
.sp-looming-parcel-mark{fill:oklch(.25 .04 60);font-size:12px;font-weight:700}
.sp-looming-parcel-mat{fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:2;stroke-linejoin:round}
.sp-looming-parcel-hop{transform-box:view-box;transform-origin:0 0}
.sp-looming-parcel-hop[data-move=a]{animation:sp-looming-parcel-hop 950ms ease-out}
.sp-looming-parcel-hop[data-move=b]{animation:sp-looming-parcel-skip 950ms ease-out}
.sp-looming-parcel-say{display:flex;justify-content:space-between;align-items:center;gap:12px}
.sp-looming-parcel-say p{font-size:13px;color:var(--sp-quiet);margin:0;line-height:1.4;min-width:0}
.sp-looming-parcel-say strong{display:block;font-size:15px;color:var(--sp-ink)}
.sp-looming-parcel button{flex:none;min-height:40px;padding:0 16px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-looming-parcel button:active{scale:.96}
@keyframes sp-looming-parcel-hop{12%{scale:1.08 .9}32%{translate:0 -18px;scale:.95 1.06;rotate:-4deg}52%{translate:0 0;scale:1.08 .9}70%{translate:0 -7px;scale:1;rotate:2.500deg}84%{translate:0 0;scale:1.04 .96}}
@keyframes sp-looming-parcel-skip{12%{scale:1.08 .9}32%{translate:0 -18px;scale:.95 1.06;rotate:4deg}52%{translate:0 0;scale:1.08 .9}70%{translate:0 -7px;scale:1;rotate:-2.500deg}84%{translate:0 0;scale:1.04 .96}}
@media (prefers-reduced-motion:reduce){.sp-looming-parcel-hop[data-move]{animation:none}.sp-looming-parcel button,.sp-looming-parcel-post{transition:none}}
@media (forced-colors:active){.sp-looming-parcel-box{fill:Canvas;stroke:CanvasText}}
`;

export interface LoomingParcelStage {
  /** Where the parcel is, such as “Out for delivery”. */
  title: string;
  /** When, or what happens next. */
  note: string;
}

export interface LoomingParcelProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The stages from the warehouse to the door, in order. */
  stages: readonly LoomingParcelStage[];
  /** What is written on the parcel. */
  order?: string;
  /** The stage it is at to begin with. */
  defaultStage?: number;
  /** Called when the button moves the parcel on. */
  onStageChange?: (stage: number) => void;
}

const HORIZON = 62;
const FLOOR = 244;
/** How far away the warehouse is, counted in doorsteps. */
const FAR = 5.5;

/** Where a place on the road lands on screen: its size and height, by the rules of a perspective drawing. */
function place(progress: number) {
  const size = 1 / (FAR - Math.min(1, progress) * (FAR - 1));
  return { size, y: HORIZON + (FLOOR - HORIZON) * size };
}

/** A delivery tracker drawn in perspective. The parcel starts as a speck by the warehouse and fills your doorstep when it arrives. */
export function LoomingParcel({ stages, order = 'Order 4817', defaultStage = 0, onStageChange, className, ...props }: LoomingParcelProps) {
  const [stage, setStage] = useState(defaultStage);
  const [moves, setMoves] = useState(0);
  // The first stages are a long way off, so they take big strides to be seen to move.
  const at = (index: number): number => 1 - (1 - index / Math.max(1, stages.length - 1)) ** 1.7;
  const [progress = 0] = useTween([at(stage)], { bounce: 0, duration: 1000 });
  const parcel = place(Math.max(0, progress));
  const clip = useId().replace(/[^\w-]/g, '');
  const arrived = stage === stages.length - 1;
  const current = stages[stage];

  return (
    <>
      <Style name="looming-parcel">{css}</Style>
      <div {...props} className={classes('sp sp-looming-parcel', className)}>
        <svg viewBox="0 0 320 264" role="img" aria-label={`${order}: ${current?.title}, stage ${stage + 1} of ${stages.length}`}>
          <clipPath id={clip}>
            <rect width="320" height="264" rx="14" />
          </clipPath>
          <g clipPath={`url(#${clip})`}>
            <rect className="sp-looming-parcel-land" y={HORIZON} width="320" height={264 - HORIZON} />
            <path className="sp-looming-parcel-road" d={`M153 ${HORIZON}H167L392 272H-72Z`} />
            <path className="sp-looming-parcel-line" d={`M0 ${HORIZON}H320`} />
            {/* The warehouse, a long way off. */}
            <path className="sp-looming-parcel-house" d={`M128 ${HORIZON}V46l12-9 12 9 12-9 12 9 12-9v25ZM180 43V28h7v12`} />
            {Array.from({ length: 13 }, (_, index) => {
              // Dashes of equal length on the ground, so they grow as they come.
              const near = place(1.1 - index * 0.09);
              const far = place(1.1 - index * 0.09 - 0.045);
              return <path key={index} className="sp-looming-parcel-dash" d={`M${160 - far.size * 5} ${far.y}H${160 + far.size * 5}L${160 + near.size * 5} ${near.y}H${160 - near.size * 5}Z`} />;
            })}
            {stages.slice(1, -1).map((entry, index) => {
              const post = place(at(index + 1));
              const side = index % 2 ? 1 : -1;
              const passed = stage >= index + 1;
              return (
                <g key={entry.title} transform={`translate(${160 + side * (14 + 190 * post.size)} ${post.y}) scale(${(0.34 + post.size * 1.5).toFixed(3)})`}>
                  <path className="sp-looming-parcel-stake" d="M0 0V-40" />
                  <circle className="sp-looming-parcel-post" data-passed={passed || undefined} cy="-52" r="16" />
                  <path className="sp-looming-parcel-line" style={{ stroke: passed ? 'var(--sp-on-tone)' : 'var(--sp-ink)' }} d={passed ? 'M-7-52l5 5 9-10' : 'M0-59v7l5 3'} />
                </g>
              );
            })}
            {/* The doorstep. */}
            <path className="sp-looming-parcel-mat" d="M54 232h212l20 26H34Z" />
            <g transform={`translate(160 ${parcel.y.toFixed(2)}) scale(${(parcel.size * 1.22).toFixed(4)})`}>
              <ellipse className="sp-looming-parcel-shadow" cx="10" cy="1" rx="82" ry="12" />
              <g key={moves} className="sp-looming-parcel-hop" data-move={moves ? (moves % 2 ? 'a' : 'b') : undefined}>
                <g transform="translate(-10 0)">
                  <path className="sp-looming-parcel-box" fill="oklch(.84 .075 72)" d="M-58-90-36-116H86L64-90Z" />
                  <path className="sp-looming-parcel-box" fill="oklch(.6 .09 62)" d="M64 0V-90L86-116V-24Z" />
                  <path className="sp-looming-parcel-box" fill="oklch(.74 .09 68)" d="M-58 0V-90H64V0Z" />
                  <path fill="var(--sp-tone)" d="M-9-90 13-116H35L13-90ZM-9-90H13v24l-5.500-4-5.500 4-5.500-4-5.500 4Z" />
                  <rect className="sp-looming-parcel-label" x="-46" y="-54" width="88" height="42" rx="3" />
                  <text className="sp-looming-parcel-mark" x="-39" y="-38">
                    {order}
                  </text>
                  <path fill="#222" d="M-39-31h3v12h-3zm5 0h1v12h-1zm4 0h5v12h-5zm8 0h2v12h-2zm5 0h1v12h-1zm4 0h5v12h-5zm8 0h2v12h-2zm5 0h4v12h-4z" />
                </g>
              </g>
            </g>
          </g>
        </svg>
        <div className="sp-looming-parcel-say">
          <p role="status">
            <strong>{current?.title}</strong>
            {current?.note}
          </p>
          <button
            type="button"
            onClick={() => {
              const next = arrived ? 0 : stage + 1;
              setStage(next);
              setMoves(moves + 1);
              onStageChange?.(next);
            }}
          >
            {arrived ? 'Replay' : 'Next scan'}
          </button>
        </div>
      </div>
    </>
  );
}
