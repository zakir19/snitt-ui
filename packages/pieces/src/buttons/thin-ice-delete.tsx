'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

type Spot = readonly [number, number];

const WIDE = 256;
const HIGH = 72;
/** Where the finger keeps striking: beside the word, so the star is seen. */
const HIT: Spot = [206, 49];
/** Where the cracks reach the edge, going round, with the corners that lie between. */
const RIM: readonly { at: Spot; corner?: Spot }[] = [
  { at: [112, 0] },
  { at: [186, 0], corner: [WIDE, 0] },
  { at: [WIDE, 22] },
  { at: [WIDE, 56], corner: [WIDE, HIGH] },
  { at: [180, HIGH] },
  { at: [96, HIGH], corner: [0, HIGH] },
  { at: [0, 46], corner: [0, 0] },
  { at: [46, 0] },
];
// Partway out, each crack bends: that ring is where the ice breaks across.
const BEND: readonly Spot[] = RIM.map(({ at }, index) => {
  const share = [0.34, 0.55, 0.6, 0.62, 0.6, 0.3, 0.2, 0.26][index] ?? 0.45;
  const kink = index % 2 ? 4 : -4;
  return [HIT[0] + (at[0] - HIT[0]) * share + kink, HIT[1] + (at[1] - HIT[1]) * share - kink / 2];
});
const round = <T,>(list: readonly T[], index: number): T => list[(index + list.length) % list.length] as T;

const SHARDS: readonly (readonly Spot[])[] = RIM.flatMap(({ at, corner }, index) => {
  const next = round(RIM, index + 1);
  const bend = round(BEND, index);
  const bent = round(BEND, index + 1);
  return [
    [HIT, bend, bent],
    [bend, at, ...(corner ? [corner] : []), next.at, bent],
  ];
});

/** A crack never runs straight: every stretch of it kinks once, to one side or the other. */
const line = (...spots: Spot[]): string =>
  spots.reduce((path, [x, y], index) => {
    if (!index) return `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const [fromX, fromY] = spots[index - 1] as Spot;
    const long = Math.hypot(x - fromX, y - fromY) || 1;
    const kink = ((x + y) % 2 > 1 ? 1 : -1) * Math.min(3.5, long * 0.09);
    const midX = (fromX + x) / 2 - ((y - fromY) / long) * kink;
    const midY = (fromY + y) / 2 + ((x - fromX) / long) * kink;
    return `${path}L${midX.toFixed(1)} ${midY.toFixed(1)}L${x.toFixed(1)} ${y.toFixed(1)}`;
  }, '');
/** The crushed spot under the finger. */
const STAR = [9, 6, 8, 5, 9, 6, 7].map((long, index) => `M${HIT[0]} ${HIT[1]}l${(Math.cos(index * 0.9) * long).toFixed(1)} ${(Math.sin(index * 0.9) * long).toFixed(1)}`).join('');
/** First press: a star. Second: it runs to the edges. */
const CRACKS = [
  STAR + [0, 2, 3, 5, 6].map((index) => line(HIT, round(BEND, index))).join('') + line(round(BEND, 2), round(RIM, 2).at) + line(round(BEND, 3), round(RIM, 3).at) + line(round(BEND, 0), round(RIM, 0).at),
  [1, 4, 7].map((index) => line(HIT, round(BEND, index))).join('') +
    [1, 4, 5, 6, 7].map((index) => line(round(BEND, index), round(RIM, index).at)).join('') +
    [0, 1, 3, 4, 5, 7].map((index) => line(round(BEND, index), round(BEND, index + 1))).join(''),
];

// lint-ok: physical - ripples sit where the ice was struck, whichever way the text runs
const css = `
.sp-thin-ice-delete{--ice:color-mix(in oklab,var(--sp-tone) 13%,var(--sp-card));--water:color-mix(in oklab,var(--sp-tone) 34%,#03070d);position:relative;display:block;width:${WIDE}px;height:${HIGH}px;border:1px solid transparent;border-radius:14px;font-size:17px;font-weight:650;transition:scale var(--sp-press)}
.sp-thin-ice-delete:active{scale:.97}
.sp-thin-ice-delete-water{position:absolute;inset:-1px;display:grid;place-items:center;overflow:clip;border-radius:14px;background:var(--water);color:#fff;box-shadow:inset 0 5px 12px rgb(0 0 0/.55)}
.sp-thin-ice-delete-water::before,.sp-thin-ice-delete-water::after{content:'';position:absolute;left:80%;top:68%;width:70px;height:26px;margin:-13px 0 0 -35px;border:1.5px solid rgb(255 255 255/.35);border-radius:50%;opacity:0}
.sp-thin-ice-delete-undo{opacity:0;translate:0 6px;transition:opacity 120ms,translate var(--sp-press)}
.sp-thin-ice-delete-shard{visibility:hidden;position:absolute;inset:-1px;display:grid;place-items:center;border-radius:14px;background:linear-gradient(168deg,light-dark(#fff,rgb(255 255 255/.14)),transparent 55%),var(--ice);box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--sp-tone) 45%,transparent);transition:translate var(--sp-move),rotate var(--sp-move),scale var(--sp-move),transform var(--sp-move),opacity 200ms,filter 300ms}
.sp-thin-ice-delete-ice{position:absolute;inset:-1px;border-radius:14px;background:linear-gradient(168deg,light-dark(#fff,rgb(255 255 255/.14)),transparent 55%),var(--ice);box-shadow:inset 0 0 0 1px color-mix(in oklab,var(--sp-tone) 45%,transparent)}
.sp-thin-ice-delete-label{position:absolute;inset:-1px;z-index:1;display:grid;place-items:center;text-shadow:0 0 3px var(--ice),0 0 3px var(--ice),0 0 6px var(--ice),0 0 6px var(--ice)}
.sp-thin-ice-delete[data-broken] :is(.sp-thin-ice-delete-ice,.sp-thin-ice-delete-label){visibility:hidden}
.sp-thin-ice-delete-cracks{position:absolute;inset:-1px;width:calc(100% + 2px);height:calc(100% + 2px);fill:none;stroke-linejoin:bevel;pointer-events:none;transition:opacity 80ms;mask:radial-gradient(29% 27% at 50% 50%,#0000 82%,#000 100%)}
.sp-thin-ice-delete-cracks path{stroke-dasharray:1;stroke-dashoffset:1;opacity:0;transition:stroke-dashoffset 200ms var(--sp-out),opacity 0s 200ms}
.sp-thin-ice-delete-cracks path[data-on]{stroke-dashoffset:0;opacity:1;transition:stroke-dashoffset 200ms var(--sp-out)}
.sp-thin-ice-delete-dark{stroke:color-mix(in oklab,var(--sp-ink) 82%,transparent);stroke-width:1.4}
.sp-thin-ice-delete-light{stroke:light-dark(#fff,rgb(255 255 255/.35));stroke-width:1.3;translate:1px 1px}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-cracks{opacity:0}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-shard{visibility:visible;translate:var(--x) var(--y);rotate:var(--spin);scale:.6;transform:perspective(260px) rotateX(var(--tip)) rotateY(var(--roll));opacity:0;filter:brightness(.6);transition:translate 720ms cubic-bezier(.35,0,.65,.7) var(--wait),rotate 720ms cubic-bezier(.35,0,.65,.7) var(--wait),transform 520ms cubic-bezier(.3,.1,.5,1) var(--wait),scale 720ms cubic-bezier(.5,0,.7,.6) var(--wait),opacity 300ms ease-in calc(var(--wait) + 420ms),filter 500ms ease-in calc(var(--wait) + 120ms)}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-undo{opacity:1;translate:0 0;transition:opacity 260ms 620ms,translate var(--sp-pop) 620ms}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-water::before{animation:sp-thin-ice-delete-ripple 900ms ease-out 340ms}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-water::after{animation:sp-thin-ice-delete-ripple 900ms ease-out 600ms}
@keyframes sp-thin-ice-delete-ripple{from{scale:.2;opacity:1}to{scale:2.6;opacity:0}}
@media (prefers-reduced-motion:reduce){
.sp-thin-ice-delete,.sp-thin-ice-delete-undo,.sp-thin-ice-delete-cracks path,.sp-thin-ice-delete-cracks path[data-on]{transition:none}
.sp-thin-ice-delete-shard{transition:opacity 200ms}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-shard{visibility:hidden;translate:none;rotate:none;scale:none;transform:none;transition:opacity 250ms}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-undo{transition:opacity 250ms}
.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-water::before,.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-water::after{animation:none}
}
@media (forced-colors:active){.sp-thin-ice-delete{border-color:ButtonText}.sp-thin-ice-delete[data-broken] .sp-thin-ice-delete-shard{visibility:hidden}}
`;

export interface ThinIceDeleteProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What gets deleted, such as “Delete draft”. */
  children: ReactNode;
  /** How many presses break the ice. */
  presses?: number;
  /** Shown on the water afterwards. Pressing it freezes the button over again. */
  undo?: string;
  /** Called when the ice breaks. */
  onDelete?: () => void;
  /** Called when the delete is taken back. */
  onUndo?: () => void;
}

/**
 * A delete button on thin ice. Every press cracks it further, the last one
 * breaks it and the pieces tip into dark water. Undo is what floats up.
 */
export function ThinIceDelete({ children, presses = 3, undo = 'Undo delete', onDelete, onUndo, onClick, onBlur, className, type = 'button', ...props }: ThinIceDeleteProps) {
  const [count, setCount] = useState(0);
  const broken = count >= presses;
  // With fewer or more presses, the two sets of cracks still arrive in order.
  const stage = count && Math.min(2, Math.ceil((count / Math.max(1, presses - 1)) * 2));
  const left = presses - count;

  return (
    <>
      <Style name="thin-ice-delete">{css}</Style>
      <button
        {...props}
        type={type}
        className={classes('sp sp-thin-ice-delete', className)}
        data-broken={broken || undefined}
        onClick={(event) => {
          onClick?.(event);
          if (broken) {
            setCount(0);
            onUndo?.();
          } else {
            setCount(count + 1);
            if (count + 1 === presses) onDelete?.();
          }
        }}
        onBlur={(event) => {
          onBlur?.(event);
          // Walk away before it breaks and it freezes over again.
          if (!broken) setCount(0);
        }}
      >
        <span className="sp-thin-ice-delete-water">
          <span className="sp-thin-ice-delete-undo" aria-hidden={!broken}>
            {undo}
          </span>
        </span>
        <span className="sp-thin-ice-delete-ice" aria-hidden="true" />
        {!broken && <span className="sp-thin-ice-delete-label">{children}</span>}
        {SHARDS.map((shard, index) => {
          const x = shard.reduce((sum, spot) => sum + spot[0], 0) / shard.length;
          const y = shard.reduce((sum, spot) => sum + spot[1], 0) / shard.length;
          const far = Math.hypot(x - HIT[0], y - HIT[1]);
          return (
            <span
              key={index}
              className="sp-thin-ice-delete-shard"
              aria-hidden="true"
              style={{
                clipPath: `polygon(${shard.map(([px, py]) => `${(px / WIDE) * 100}% ${(py / HIGH) * 100}%`).join()})`,
                transformOrigin: `${x}px ${y}px`,
                // Pieces slide in towards the hole and turn, the ones nearest the blow first.
                ...vars({ '--x': `${(HIT[0] - x) * 0.22}px`, '--y': `${(HIT[1] - y) * 0.2 + 9}px`, '--spin': `${(index % 2 ? 1 : -1) * (9 + ((index * 17) % 23))}deg`, '--tip': `${y < HIT[1] ? -58 : 58}deg`, '--roll': `${x < HIT[0] ? 44 : -44}deg`, '--wait': `${Math.round(far * 1.5)}ms` }),
              }}
            >
              {children}
            </span>
          );
        })}
        <svg className="sp-thin-ice-delete-cracks" viewBox={`0 0 ${WIDE} ${HIGH}`} aria-hidden="true">
          {['light', 'dark'].map((shade) =>
            CRACKS.map((path, index) => <path key={shade + index} className={`sp-thin-ice-delete-${shade}`} d={path} pathLength={1} data-on={stage > index || undefined} />),
          )}
        </svg>
        <span role="status" className="sp-sr">
          {broken ? 'Deleted' : count ? `The ice is cracking. Press ${left} more ${left === 1 ? 'time' : 'times'} to delete.` : ''}
        </span>
      </button>
    </>
  );
}
