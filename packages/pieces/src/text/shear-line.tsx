import type { ComponentProps } from 'react';
import { hash } from '../kit/random.ts';
import { letters, vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-shear-line{display:block;container-type:inline-size;overflow:clip;padding-block:.1em;line-height:1}
.sp-shear-line-lock{position:relative;display:flex;width:max-content;margin-inline:auto;padding-inline:1.1em .3em;height:2.45em;font-size:min(1em,calc(100cqi / (var(--n)*.72 + 1.5)));animation:sp-shear-line-turn 620ms 1650ms both}
.sp-shear-line-row{position:relative;display:flex;direction:ltr;font-family:ui-monospace,'Cascadia Mono',Menlo,Consolas,monospace}
.sp-shear-line-cell{position:relative;width:.72em;height:1em;margin-top:.1em;text-align:center}
.sp-shear-line-pin{position:absolute;inset:0;animation:sp-shear-line-lift 1500ms both}
.sp-shear-line-pin>i{position:absolute;top:1.1em;left:calc(50% - .1em);width:.2em;border-radius:.04em .04em 0 0;background:var(--sp-edge);clip-path:polygon(0 0,100% 0,100% calc(100% - .07em),50% 100%,0 calc(100% - .07em))}
.sp-shear-line-key{position:absolute;top:1.1em;left:0;width:100%;height:1.12em;animation:sp-shear-line-push 1500ms both}
.sp-shear-line-blade{position:absolute;top:0;bottom:0;left:0;width:100%;background:var(--sp-tone)}
.sp-shear-line-blade::after{content:'';position:absolute;left:0;right:.5em;top:.93em;height:.05em;background:var(--sp-paper);opacity:.55}
.sp-shear-line-bow{position:absolute;right:100%;top:.3em;width:.86em;height:.86em;border:.17em solid var(--sp-tone);border-radius:50%}
.sp-shear-line-mark{position:absolute;inset-inline:0;top:1.13em;height:2px;background:var(--sp-ink);animation:sp-shear-line-set 300ms var(--sp-out) 1500ms both}
@keyframes sp-shear-line-push{from{translate:-100% 0}to{translate:0 0}}
@keyframes sp-shear-line-lift{from{translate:0 var(--drop)}to{translate:0 0}}
@keyframes sp-shear-line-turn{45%{rotate:-6deg}62%{rotate:-6deg;animation-timing-function:cubic-bezier(.6,0,1,.6)}80%{rotate:1.2deg}}
@keyframes sp-shear-line-set{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}
@media (prefers-reduced-motion:reduce){.sp-shear-line-lock,.sp-shear-line-pin,.sp-shear-line-key,.sp-shear-line-mark{animation:none}}
@media (forced-colors:active){.sp-shear-line-blade,.sp-shear-line-pin>i,.sp-shear-line-mark{forced-color-adjust:none;background:CanvasText}}
`;

// lint-ok: physical - the key goes into the lock from the left, and the row is always drawn left to right.
/** Pin lengths come in a few fixed steps, as in a real lock. In em. */
const DEPTHS = [0.14, 0.28, 0.42, 0.56];
/** The top of the key below the common line, where it has no tooth. */
const LOW = 1;
const SAMPLES = 120;

const curve = (value: (t: number) => number): string => `linear(${Array.from({ length: SAMPLES + 1 }, (_, step) => value(step / SAMPLES).toFixed(3)).join(',')})`;
/** How far in the key is at a moment: pushed quickly, seated gently. */
const pushed = (t: number): number => 1 - (1 - t) ** 2.2;

/** The corners of the key, in letters across and em of tooth. The pins ride exactly this line. */
function profile(depths: number[]): [number, number][] {
  const points: [number, number][] = depths.flatMap((depth, index): [number, number][] => [
    [index + 0.32, depth],
    [index + 0.68, depth],
  ]);
  return [[0, depths[0] ?? 0], ...points, [depths.length - 0.05, 0.16], [depths.length + 0.28, -0.04]];
}

function toothAt(points: [number, number][], x: number): number {
  const next = points.findIndex(([at]) => at >= x);
  if (next < 0) return 0;
  const [to, high] = points[next] ?? [0, 0];
  const [from, low] = points[next - 1] ?? [to, high];
  return to === from ? high : low + ((high - low) * (x - from)) / (to - from);
}

export interface ShearLineProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** One short word or two, ten letters or so. Letters without descenders look best. */
  children: string;
}

/** Letters standing on lock pins of uneven height. A key slides in under them, and when it is home every letter sits on one line and the lock turns. */
export function ShearLine({ children, className, style, ...props }: ShearLineProps) {
  const chars = letters(children);
  const count = chars.length;
  const depths = chars.reduce<number[]>((list, _, index) => {
    const pick = Math.floor(hash(index, 11) * DEPTHS.length);
    const depth = DEPTHS[pick] ?? 0.28;
    return [...list, depth === list[index - 1] ? (DEPTHS[(pick + 2) % DEPTHS.length] ?? 0.28) : depth];
  }, []);
  const points = profile(depths);
  const blade = points.map(([x, tooth]) => `${((x / count) * 100).toFixed(2)}% ${(LOW - tooth).toFixed(2)}em`).join(',');

  return (
    <>
      <Style name="shear-line">{css}</Style>
      <span {...props} className={classes('sp sp-shear-line', className)} style={{ ...vars({ '--n': count }), ...style }}>
        <span className="sp-sr">{children}</span>
        <span className="sp-shear-line-lock" aria-hidden="true">
          <span className="sp-shear-line-row">
            {chars.map((char, index) => {
              const depth = depths[index] ?? 0.28;
              return (
                <span key={index} className="sp-shear-line-cell">
                  <span className="sp-shear-line-pin" style={{ ...vars({ '--drop': `${depth}em` }), animationTimingFunction: curve((t) => toothAt(points, index + 0.5 + (1 - pushed(t)) * count) / depth) }}>
                    {char}
                    {char.trim() !== '' && <i style={{ height: `${(LOW - depth - 0.06).toFixed(2)}em` }} />}
                  </span>
                </span>
              );
            })}
            <span className="sp-shear-line-key" style={{ animationTimingFunction: curve(pushed) }}>
              <span className="sp-shear-line-blade" style={{ clipPath: `polygon(0 100%,${blade},100% 100%)` }} />
              <span className="sp-shear-line-bow" />
            </span>
            <span className="sp-shear-line-mark" />
          </span>
        </span>
      </span>
    </>
  );
}
