import type { ComponentProps, ReactNode } from 'react';
import { createRandom } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const WIDTH = 320;
const HEIGHT = 260;
const INSET = 24;
const BETWEEN = 76;

const css = `
.sp-caddis-border{--sand:light-dark(#c9ab7c,#b79a70);--slate:light-dark(#66707c,#8b96a3);--rust:light-dark(#a5613c,#bd7650);--moss:light-dark(#7c8355,#959d69);--chalk:light-dark(#d8d2c4,#d5cebd);--bark:light-dark(#6b4a2f,#a17a56);position:relative;display:grid;place-items:center;width:min(100%,360px);aspect-ratio:${WIDTH}/${HEIGHT};text-align:center}
.sp-caddis-border svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.sp-caddis-border-body{position:relative;max-width:64%}
.sp-caddis-border-nudge{animation:sp-caddis-border-nudge 260ms var(--hit) ease-out}
.sp-caddis-border-bit{transform-box:fill-box;transform-origin:center;animation:sp-caddis-border-carry 620ms var(--d) both}
.sp-caddis-border-bit path{stroke:#0005;stroke-width:1}
.sp-caddis-border-shine{fill:#fff;opacity:.28;stroke:none!important}
.sp-caddis-border-twig{fill:none;stroke:var(--bark)!important;stroke-width:6!important;stroke-linecap:round;stroke-linejoin:round}
/* Carried in, turned one way and the other until it fits, then pressed home. */
@keyframes sp-caddis-border-carry{0%{opacity:0;translate:var(--x) var(--y);rotate:var(--spin);scale:1.15}12%{opacity:1}46%{translate:calc(var(--x)*.18) calc(var(--y)*.18);rotate:calc(var(--spin)*-.22)}62%{rotate:calc(var(--spin)*.1)}76%{translate:0 0;rotate:0deg;scale:1.12}88%{scale:.9}100%{scale:1}}
@keyframes sp-caddis-border-nudge{35%{translate:var(--px) var(--py)}}
@media (prefers-reduced-motion:reduce){.sp-caddis-border-bit,.sp-caddis-border-nudge{animation:none}}
@media (forced-colors:active){.sp-caddis-border-bit path{stroke:CanvasText}}
`;

const STONES = ['sand', 'slate', 'rust', 'chalk', 'sand', 'moss', 'slate', 'chalk'];

interface Bit {
  x: number;
  y: number;
  /** Along the wall, in degrees. */
  turn: number;
  /** Where the wall runs on to. */
  along: readonly [number, number];
  /** Which way is out. */
  out: readonly [number, number];
  path: string;
  shine: string;
  fill: string | null;
}

/** A rounded outline through points around a centre, so no two pebbles match. */
function pebble(random: () => number, long: number, wide: number): [string, string] {
  const points = Array.from({ length: 7 }, (_, index) => {
    const angle = (index / 7) * Math.PI * 2;
    const reach = 0.84 + random() * 0.3;
    return [Math.cos(angle) * long * reach, Math.sin(angle) * wide * reach] as const;
  });
  const draw = (size: number, dx: number, dy: number): string => {
    const mid = points.map(([x, y], index) => {
      const [nx, ny] = points[(index + 1) % points.length]!;
      return `${(((x + nx) / 2) * size + dx).toFixed(1)} ${(((y + ny) / 2) * size + dy).toFixed(1)}`;
    });
    const bends = mid.map((end, index) => {
      const [x, y] = points[(index + 1) % points.length]!;
      return `Q${(x * size + dx).toFixed(1)} ${(y * size + dy).toFixed(1)} ${mid[(index + 1) % mid.length] ?? end}`;
    });
    return `M${mid[0]}${bends.join('')}Z`;
  };
  return [draw(1, 0, 0), draw(0.42, -long * 0.18, -wide * 0.34)];
}

/** Lays pebbles and twigs end to end round the wall, each a little off the line. */
function build(seed: number): Bit[] {
  const random = createRandom(seed);
  const corners = [
    [INSET, INSET],
    [WIDTH - INSET, INSET],
    [WIDTH - INSET, HEIGHT - INSET],
    [INSET, HEIGHT - INSET],
  ] as const;
  return corners.flatMap(([fromX, fromY], side) => {
    const [toX, toY] = corners[(side + 1) % 4]!;
    const length = Math.hypot(toX - fromX, toY - fromY);
    const along = [(toX - fromX) / length, (toY - fromY) / length] as const;
    const sizes: number[] = [];
    let used = 0;
    while (used < length - 14) {
      const size = random() < 0.2 ? 44 : 20 + random() * 14;
      sizes.push(size);
      used += size;
    }
    let at = 0;
    return sizes.map((raw) => {
      const size = (raw * length) / used;
      const middle = at + size / 2;
      at += size;
      const off = (random() - 0.5) * 7;
      const twig = raw === 44;
      const half = size / 2 + 2;
      const [path, shine] = twig
        ? [`M${-half} ${(random() * 4 - 2).toFixed(1)}L${(-half / 4).toFixed(1)} ${(random() * 6 - 3).toFixed(1)}L${half.toFixed(1)} ${(random() * 4 - 2).toFixed(1)}M${(half / 5).toFixed(1)} 0l7 -9`, '']
        : pebble(random, half, 9 + random() * 7);
      return {
        x: Number((fromX + along[0] * middle + along[1] * off).toFixed(1)),
        y: Number((fromY + along[1] * middle - along[0] * off).toFixed(1)),
        turn: side * 90,
        along,
        out: [along[1], -along[0]] as const,
        path,
        shine,
        fill: twig ? null : `var(--${STONES[Math.floor(random() * STONES.length)]})`,
      };
    });
  });
}

export interface CaddisBorderProps extends ComponentProps<'div'> {
  /** What the wall is built around. Keep it short, the frame keeps its shape. */
  children: ReactNode;
  /** Another number gathers other pebbles. */
  seed?: number;
}

/** A frame that builds itself like a caddis case: each pebble and twig is carried in, turned until it fits and pressed against the last. */
export function CaddisBorder({ children, seed = 7, className, ...props }: CaddisBorderProps) {
  const bits = build(seed);
  return (
    <>
      <Style name="caddis-border">{css}</Style>
      <div {...props} className={classes('sp sp-caddis-border', className)}>
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
          {bits.map(({ x, y, turn, along, out, path, shine, fill }, index) => (
            <g key={index} transform={`translate(${x} ${y})`}>
              {/* The next one arriving shoves this one along. */}
              <g className="sp-caddis-border-nudge" style={vars({ '--hit': `${(index + 1) * BETWEEN + 470}ms`, '--px': `${(along[0] * 3).toFixed(1)}px`, '--py': `${(along[1] * 3).toFixed(1)}px` })}>
                <g
                  className="sp-caddis-border-bit"
                  style={vars({ '--d': `${index * BETWEEN}ms`, '--x': `${(out[0] * 34 + along[0] * 18).toFixed(1)}px`, '--y': `${(out[1] * 34 + along[1] * 18).toFixed(1)}px`, '--spin': `${index % 2 ? 130 : -110}deg` })}
                >
                  <g transform={`rotate(${turn})`}>
                    {fill ? <path d={path} style={{ fill }} /> : <path d={path} className="sp-caddis-border-twig" />}
                    {shine && <path d={shine} className="sp-caddis-border-shine" />}
                  </g>
                </g>
              </g>
            </g>
          ))}
        </svg>
        <div className="sp-caddis-border-body">{children}</div>
      </div>
    </>
  );
}
