'use client';

import { useId, useState, type ComponentProps } from 'react';
import { createRandom } from '../kit/random.ts';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const W = 88;
const H = 112;

const css = `
.sp-thumbworn-file{display:flex;justify-content:center;gap:clamp(8px,4vw,20px);width:100%;color:var(--sp-ink)}
.sp-thumbworn-file button{display:grid;justify-items:center;gap:4px;width:96px;padding:8px 2px;border-radius:12px;font-size:13px;line-height:1.3;text-align:center;font-variant-numeric:tabular-nums}
.sp-thumbworn-file-name{font-weight:650;margin-top:6px}
.sp-thumbworn-file-count{color:var(--sp-quiet)}
.sp-thumbworn-file svg{width:${W}px;height:${H}px;overflow:visible;direction:ltr;transition:translate var(--sp-press)}
.sp-thumbworn-file button:hover svg{translate:0 -3px}
.sp-thumbworn-file button:active svg{translate:0 1px}
.sp-thumbworn-file-page{fill:var(--sp-card);stroke:var(--sp-edge);stroke-width:1.5}
.sp-thumbworn-file-text{fill:var(--sp-line)}
.sp-thumbworn-file-head{fill:var(--sp-quiet)}
.sp-thumbworn-file-corner{transform:translate(${W}px,${H}px) scale(var(--k));transition:transform var(--sp-loose)}
.sp-thumbworn-file-lift{transform-origin:0 0}
.sp-thumbworn-file-lift[data-new]{animation:sp-thumbworn-file-lift 620ms cubic-bezier(.3,.7,.4,1)}
.sp-thumbworn-file-flap{stroke:var(--sp-edge);stroke-width:1.5;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.sp-thumbworn-file-cast{fill:light-dark(oklch(.3 .04 260/.22),oklch(0 0 0/.6))}
.sp-thumbworn-file-grime{opacity:var(--o);transition:opacity 500ms}
.sp-thumbworn-file-smear{fill:var(--sp-quiet);opacity:.16}
.sp-thumbworn-file-print{fill:none;stroke:var(--sp-quiet);stroke-width:1.1;stroke-linecap:round;transform-box:fill-box;transform-origin:center}
.sp-thumbworn-file-print[data-new]{animation:sp-thumbworn-file-press 420ms cubic-bezier(.2,.9,.3,1) both}
@keyframes sp-thumbworn-file-lift{35%{scale:1.45}}
@keyframes sp-thumbworn-file-press{from{opacity:0;scale:1.45}55%{opacity:1;scale:.94}}
@media (prefers-reduced-motion:reduce){.sp-thumbworn-file svg,.sp-thumbworn-file-corner{transition:none}.sp-thumbworn-file-lift[data-new],.sp-thumbworn-file-print[data-new]{animation:none}}
@media (forced-colors:active){.sp-thumbworn-file-print{stroke:CanvasText}}
`;

export interface ThumbwornFileProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The files and how often each has been opened so far. */
  files: readonly { name: string; opens: number }[];
  /** Called when a file is opened. */
  onOpen?: (name: string) => void;
}

/** Where each print lands, counted from the fold, so that they build up without piling into one blot. */
const PRESSES = [[0, 0], [-23, 4], [1, -31], [-24, -28]] as const;

/** One thumb: ridges looped inside one another, open below and broken here and there, never the same twice. */
function print(seed: number): string {
  const random = createRandom(seed);
  let path = '';
  for (let ring = 0; ring < 6; ring += 1) {
    const [rx, ry] = [1.2 + ring * 1.9, 2 + ring * 3.1];
    const at = (degrees: number) => `${(rx * Math.cos((degrees * Math.PI) / 180)).toFixed(1)} ${(ring * 1.1 + ry * Math.sin((degrees * Math.PI) / 180)).toFixed(1)}`;
    const arc = (from: number, to: number) => `M${at(from)}A${rx} ${ry} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
    const from = 105 + random() * 35;
    const to = 435 - random() * 35;
    const gap = from + 40 + random() * (to - from - 80);
    path += arc(from, gap - 9) + arc(gap + 9, to);
  }
  return path;
}

/** Files that wear like paper. The more one is opened, the further its corner curls back and the greyer the thumb mark under it. */
export function ThumbwornFile({ files, onOpen, className, ...props }: ThumbwornFileProps) {
  const [extra, setExtra] = useState<Record<string, number>>({});
  const id = useId().replace(/[^\w-]/g, '');
  return (
    <>
      <Style name="thumbworn-file">{css}</Style>
      <div {...props} className={classes('sp sp-thumbworn-file', className)}>
        {files.map((file, index) => {
          const added = extra[file.name] ?? 0;
          const opens = file.opens + added;
          // Paper gives quickly at first and then hardly at all.
          const curl = opens ? 9 + 44 * (1 - Math.exp(-opens / 15)) : 0;
          const marks = Math.min(PRESSES.length, Math.ceil(opens / 3));
          const corner = vars({ '--k': (curl / 40).toFixed(3) });
          const mask = `${id}-${index}`;
          return (
            <button
              key={file.name}
              type="button"
              onClick={() => {
                setExtra({ ...extra, [file.name]: added + 3 });
                onOpen?.(file.name);
              }}
            >
              <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
                <mask id={mask} maskUnits="userSpaceOnUse" x="-8" y="-8" width={W + 16} height={H + 16}>
                  <rect x="-8" y="-8" width={W + 16} height={H + 16} fill="#fff" />
                  <path className="sp-thumbworn-file-corner" style={corner} d="M-40 6V0L0-40H6V6Z" fill="#000" />
                </mask>
                <g mask={`url(#${mask})`}>
                  <rect className="sp-thumbworn-file-page" x=".75" y=".75" width={W - 1.5} height={H - 1.5} rx="7" />
                  <rect className="sp-thumbworn-file-head" x="12" y="14" width="40" height="6" rx="3" />
                  {[32, 43, 54, 65, 76, 87, 98].map((y, line) => (
                    <rect key={y} className="sp-thumbworn-file-text" x="12" y={y} width={[62, 56, 64, 40, 60, 50, 30][(line + index) % 7]} height="4" rx="2" />
                  ))}
                  <ellipse className="sp-thumbworn-file-grime" style={vars({ '--o': Math.min(0.42, opens * 0.014).toFixed(2) })} cx={W - curl * 0.5 - 17} cy={H - curl * 0.62 - 16} fill={`url(#${mask}-grime)`} rx="26" ry="34" transform={`rotate(-38 ${W - curl * 0.5 - 17} ${H - curl * 0.62 - 16})`} />
                  {Array.from({ length: marks }, (_, mark) => {
                    const random = createRandom(index * 37 + mark + 5);
                    // Always just ahead of the fold, where a thumb takes hold of the page.
                    const [dx, dy] = PRESSES[mark] ?? PRESSES[0];
                    const x = W - curl * 0.5 - 16 + dx + random() * 4;
                    const y = H - curl * 0.62 - 15 + dy + random() * 4;
                    return (
                      <g key={mark} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-42 + random() * 24).toFixed(0)})`} opacity={Math.min(0.85, 0.6 + opens * 0.006)}>
                        <ellipse className="sp-thumbworn-file-smear" cy="2" rx="12" ry="19" />
                        <path className="sp-thumbworn-file-print" data-new={(added > 0 && mark === marks - 1) || undefined} key={mark === marks - 1 ? added : 'old'} d={print(index * 101 + mark * 7 + 3)} />
                      </g>
                    );
                  })}
                </g>
                {curl > 0 && (
                  <g className="sp-thumbworn-file-corner" style={corner}>
                    <g key={added} className="sp-thumbworn-file-lift" data-new={added > 0 || undefined}>
                      <path className="sp-thumbworn-file-cast" d="M-42 0Q-44-24-40-42Q-20-38 0-42Z" />
                      <path className="sp-thumbworn-file-flap" fill={`url(#${mask}-bend)`} d="M-40 0Q-37-20-35-35Q-19-36 0-40Q-10-22-22-17Q-30-9-40 0Z" />
                    </g>
                  </g>
                )}
                <radialGradient id={`${mask}-grime`}>
                  <stop offset="0" stopColor="var(--sp-quiet)" />
                  <stop offset="1" stopColor="var(--sp-quiet)" stopOpacity="0" />
                </radialGradient>
                <linearGradient id={`${mask}-bend`} x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="var(--sp-card)" />
                  <stop offset=".75" stopColor="var(--sp-soft)" />
                  <stop offset="1" stopColor="var(--sp-edge)" />
                </linearGradient>
              </svg>
              <span className="sp-thumbworn-file-name">{file.name}</span>
              <span className="sp-thumbworn-file-count">
                {formatNumber(opens)} {opens === 1 ? 'open' : 'opens'}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
