import type { ComponentProps } from 'react';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-espalier-wires{position:relative;width:100%;height:100%;overflow:clip;background:var(--sp-paper)}
.sp-espalier-wires svg{position:absolute;inset:0;width:100%;height:100%}
.sp-espalier-wires-wood{fill:none;stroke:light-dark(#4a3a2e,#b39a82);stroke-linecap:round;stroke-dasharray:1 2;animation:sp-espalier-wires-grow var(--t) linear var(--d) both}
.sp-espalier-wires-leaf{animation:sp-espalier-wires-open var(--sp-loose) var(--d) both}
.sp-espalier-wires-bloom{animation:sp-espalier-wires-open 700ms cubic-bezier(.3,1.5,.5,1) var(--d) both}
.sp-espalier-wires-sway{animation:sp-espalier-wires-sway 4.6s ease-in-out var(--d) infinite alternate}
@keyframes sp-espalier-wires-grow{from{stroke-dashoffset:1;opacity:0}1%{opacity:1}to{stroke-dashoffset:0}}
@keyframes sp-espalier-wires-open{from{scale:0;rotate:-70deg}}
@keyframes sp-espalier-wires-sway{from{rotate:-4deg}to{rotate:4deg}}
@media (prefers-reduced-motion:reduce){.sp-espalier-wires-wood,.sp-espalier-wires-leaf,.sp-espalier-wires-bloom,.sp-espalier-wires-sway{animation:none}}
`;

const WIDTH = 360;
const HEIGHT = 340;
const GROUND = 322;
/** Milliseconds sap needs for one pixel of wood. */
const PACE = 3.6;
const LEAF = 'M0 0C3 -7 12 -8 17 -1C11 6 3 6 0 0Z';
const GREENS = ['var(--sp-good)', 'light-dark(#4f8f4a,#5aa866)', 'light-dark(#7aa344,#8dbb55)'];

export interface EspalierWiresProps extends ComponentProps<'div'> {
  /** How many wires, and so how many tiers of arms. */
  tiers?: number;
  /** Whether it flowers when the leaves are out. */
  blossom?: boolean;
}

/** A fruit tree trained on wires. The trunk climbs, sends two arms along each wire, and leaves and blossom open oldest wood first. */
export function EspalierWires({ tiers = 4, blossom = true, className, children, ...props }: EspalierWiresProps) {
  const gap = (GROUND - 46) / tiers;
  const wires = Array.from({ length: tiers }, (_, tier) => Math.round(GROUND - gap * (tier + 1) + 6));
  const wood: { d: string; wide: number; from: number; long: number }[] = [];
  const leaves: { x: number; y: number; turn: number; size: number; at: number; fill: string }[] = [];
  const flowers: { x: number; y: number; at: number; size: number }[] = [];
  let foot = GROUND;

  wires.forEach((y, tier) => {
    const climbed = GROUND - foot;
    const bend = tier % 2 ? 4 : -4;
    wood.push({ d: `M180 ${foot}Q${180 + bend} ${(foot + y) / 2} 180 ${y}`, wide: 11 - (tier * 7) / tiers, from: climbed, long: foot - y });
    foot = y;
    const forked = GROUND - y;
    for (const side of [-1, 1]) {
      const reach = 156 - tier * 9 - hash(tier, side + 2) * 10;
      // Three lengths, each thinner than the one before.
      let x = 180;
      let at = y + 20;
      for (let part = 0; part < 3; part++) {
        const next = 180 + (side * reach * (part + 1)) / 3;
        const lift = y - hash(tier * 7 + part, side + 5) * 3;
        const d = part === 0 ? `M180 ${y + 20}C180 ${y + 4} ${180 + side * 8} ${y} ${next} ${lift}` : `M${x} ${at}Q${(x + next) / 2} ${y + (part % 2 ? 3 : -4)} ${next} ${lift}`;
        wood.push({ d, wide: (6 - tier * 0.6) * (1 - part * 0.26), from: forked + (reach * part) / 3, long: reach / 3 });
        x = next;
        at = lift;
      }
      // Short spurs that carry the flowers, and leaves along the whole arm.
      for (let step = 1; step <= 9; step++) {
        const along = (step - 0.3 + hash(step, tier * 3 + side)) / 9.4;
        const px = 180 + side * reach * along;
        const up = step % 2 ? -1 : 1;
        const far = forked + reach * along;
        wood.push({ d: `M${px} ${y - 2}q${side * 3} ${up * 4} ${side * 2} ${up * 9}`, wide: 1.8, from: far, long: 9 });
        for (const [turn, size] of [
          [up * 55 + (side < 0 ? 180 : 0), 1.05],
          [-up * 70 + (side < 0 ? 180 : 0), 0.8],
        ] as const) {
          leaves.push({ x: px + side * 2, y: y - 2 + up * 6, turn: turn * (side < 0 ? -1 : 1) + (side < 0 ? 360 : 0), size: size * (0.85 + hash(step, turn) * 0.4), at: far, fill: GREENS[(step + tier + (turn > 0 ? 1 : 0)) % 3]! });
        }
        if (step % 3 === (tier % 2) + 1 || step === 9) flowers.push({ x: px + side * 3, y: y + up * 11 - 2, at: far, size: 0.85 + hash(tier, step) * 0.35 });
      }
    }
  });

  // The leader that will be trained along the next wire.
  const top = wires[tiers - 1]!;
  wood.push({ d: `M180 ${top}q3 -12 -1 -24`, wide: 2.6, from: GROUND - top, long: 24 });
  leaves.push({ x: 179, y: top - 24, turn: -110, size: 1, at: GROUND - top + 24, fill: GREENS[2]! }, { x: 179, y: top - 22, turn: -55, size: 0.9, at: GROUND - top + 20, fill: GREENS[1]! });

  const grown = Math.max(...wood.map(({ from, long }) => from + long)) * PACE;
  const delay = (ms: number) => `${Math.round(ms)}ms`;

  return (
    <>
      <Style name="espalier-wires">{css}</Style>
      <div {...props} className={classes('sp sp-espalier-wires', className)}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
          {Array.from({ length: 22 }, (_, row) => (
            <path key={row} d={`M-600 ${GROUND - row * 24}H960${Array.from({ length: 30 }, (_, i) => `M${-600 + i * 52 + (row % 2) * 26} ${GROUND - row * 24}v-24`).join('')}`} stroke="var(--sp-line)" strokeWidth="1" fill="none" />
          ))}
          {wires.map((y) => (
            <g key={y} stroke="var(--sp-edge)">
              <path d={`M-600 ${y + 1}H960`} strokeWidth="1.2" />
              {/* A vine eye at each end of a run of wire, and the next runs on a wide wall. */}
              <path d={[-660, -324, 12, 348, 684, 1020].map((x) => `M${x} ${y - 4}v10`).join('')} strokeWidth="3" />
            </g>
          ))}
          <path d={`M-600 ${GROUND}H960V${HEIGHT}H-600Z`} fill="var(--sp-soft)" />
          {wood.map(({ d, wide, from, long }, index) => (
            <path key={index} className="sp-espalier-wires-wood" d={d} pathLength={1} strokeWidth={wide} style={vars({ '--d': delay(from * PACE), '--t': delay(Math.max(60, long * PACE)) })} />
          ))}
          {leaves.map(({ x, y, turn, size, at, fill }, index) => (
            <g key={index} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${Math.round(turn)}) scale(${size.toFixed(2)})`}>
              <g className="sp-espalier-wires-sway" style={vars({ '--d': delay(-((index * 370) % 4600)) })}>
                {/* Oldest wood first, and the buds wake a moment after the wood is there. */}
                <path className="sp-espalier-wires-leaf" d={LEAF} fill={fill} style={vars({ '--d': delay(380 + at * PACE * 1.5 + hash(index) * 160) })} />
              </g>
            </g>
          ))}
          {blossom &&
            flowers.map(({ x, y, at, size }, index) => (
              <g key={index} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${size.toFixed(2)})`}>
                <g className="sp-espalier-wires-bloom" style={vars({ '--d': delay(grown * 0.75 + at * PACE * 1.7) })}>
                  {[0, 72, 144, 216, 288].map((turn) => (
                    <circle key={turn} cy="-4.4" r="3.9" transform={`rotate(${turn + index * 23})`} fill="light-dark(#fff,#f6e3e8)" stroke="light-dark(#d9728c,#e79aae)" strokeWidth=".9" />
                  ))}
                  <circle r="2.2" fill="light-dark(#e0a21f,#f0bb45)" />
                </g>
              </g>
            ))}
        </svg>
        {children}
      </div>
    </>
  );
}
