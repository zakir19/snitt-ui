import type { ComponentProps } from 'react';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
@property --sp-deep-shaft-d{syntax:'<integer>';inherits:true;initial-value:0}
.sp-deep-shaft{position:relative;padding-bottom:250px;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-deep-shaft-title{margin:0;padding:8px 0 4px;font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-.02em}
.sp-deep-shaft-note{margin:0 0 22px;color:var(--sp-quiet);font-size:13px}
.sp-deep-shaft-mine{position:relative;height:var(--h);overflow:clip visible;view-timeline:--sp-deep-shaft block;view-timeline-inset:40% 60%}
.sp-deep-shaft-hole{position:absolute;inset-block:0;inset-inline-start:52px;width:60px;background:var(--sp-soft);border-inline:3px solid var(--sp-ink)}
.sp-deep-shaft-hole::before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(transparent 0 30px,var(--sp-edge) 30px 32px);opacity:.45}
.sp-deep-shaft-mouth{position:absolute;top:-6px;inset-inline-start:40px;width:84px;height:6px;border-radius:3px;background:var(--sp-ink)}
.sp-deep-shaft-mark{position:absolute;inset-inline-start:0;width:52px;translate:0 -50%;font-size:12px;color:var(--sp-quiet)}
.sp-deep-shaft-mark::after{content:'';position:absolute;inset-inline-end:2px;top:50%;width:6px;border-top:1px solid var(--sp-edge)}
.sp-deep-shaft-wires{position:absolute;top:0;inset-inline-start:112px;width:30px;overflow:visible;fill:none;stroke:var(--sp-ink);stroke-width:1.5}
[dir=rtl] .sp-deep-shaft-wires{scale:-1 1}
.sp-deep-shaft-seam{position:absolute;inset-inline-start:55px;width:54px;height:4px;margin-top:-2px;background:var(--sp-tone)}
.sp-deep-shaft-aside{position:absolute;inset-inline:142px 0;translate:0 -50%;font-size:13px;line-height:1.4;color:var(--sp-quiet)}
.sp-deep-shaft-list{margin:0;padding:0;list-style:none}
.sp-deep-shaft-find{position:absolute;inset-inline:142px 0;translate:0 -50%;line-height:1.25}
.sp-deep-shaft-find b{display:block;font-size:20px;letter-spacing:-.02em}
.sp-deep-shaft-find span{font-size:13px;color:var(--sp-quiet)}
.sp-deep-shaft-find:last-child b{font-size:32px;line-height:1.1;color:var(--sp-tone-ink)}
.sp-deep-shaft-ride{position:absolute;inset:0;pointer-events:none}
.sp-deep-shaft-cage{position:sticky;top:40%;margin-inline-start:52px;width:60px;height:0}
.sp-deep-shaft-car{position:absolute;inset-inline:3px;top:-17px;height:34px;border-radius:6px;background:var(--sp-ink);color:var(--sp-paper);display:none;align-items:center;justify-content:center;font-weight:700}
.sp-deep-shaft-car::before{content:'';position:absolute;inset-inline-start:calc(50% - 1px);bottom:100%;width:2px;height:100vh;background:var(--sp-ink);clip-path:inset(calc(100% - var(--sp-deep-shaft-up,0px)) 0 0)}
.sp-deep-shaft-car i{--k:round(down,var(--sp-deep-shaft-d) / 1000,1);font-style:normal;font-size:calc(min(1,var(--k))*13px)}
.sp-deep-shaft-car i:first-child::after{content:counter(sp-deep-shaft-k) ',';counter-reset:sp-deep-shaft-k var(--k)}
.sp-deep-shaft-car i:nth-child(2)::after{content:counter(sp-deep-shaft-rest,sp-deep-shaft-three);counter-reset:sp-deep-shaft-rest calc(var(--sp-deep-shaft-d) - 1000*var(--k))}
.sp-deep-shaft-car i:last-child{font-size:calc((1 - min(1,var(--k)))*13px)}
.sp-deep-shaft-car i:last-child::after{content:counter(sp-deep-shaft);counter-reset:sp-deep-shaft var(--sp-deep-shaft-d)}
@counter-style sp-deep-shaft-three{system:numeric;symbols:'0' '1' '2' '3' '4' '5' '6' '7' '8' '9';pad:3 '0'}
@supports (animation-timeline:view()) and (width:round(down,3px,2px)){
.sp-deep-shaft-car{display:flex;animation:sp-deep-shaft-go linear both;animation-timeline:--sp-deep-shaft;animation-range:cover}
}
@keyframes sp-deep-shaft-go{from{--sp-deep-shaft-d:0;--sp-deep-shaft-up:0px}to{--sp-deep-shaft-d:var(--max);--sp-deep-shaft-up:100vh}}
@media (prefers-reduced-motion:reduce){.sp-deep-shaft-car::before{display:none}}
@media (forced-colors:active){.sp-deep-shaft-seam{background:Highlight}.sp-deep-shaft-car{border:1px solid}}
`;

export interface DeepShaftProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What is measured, shown above the mouth of the shaft. */
  label: string;
  /** What a value counts, such as “pairs”. */
  unit: string;
  /** The things to lower, in any order. Values are at least zero. */
  data: readonly { name: string; value: number }[];
  /** How far down the largest one lies, in pixels. */
  depth?: number;
  /** A sentence to meet halfway down, in the long stretch with nothing in it. */
  aside?: string;
}

/** Room a label needs, so close values can stand apart while their seams stay exact. */
const ROOM = 46;

/** Values as depths in one shaft at one true scale. Scrolling takes you down past each, and the largest lies screens below the rest. */
export function DeepShaft({ label, unit, data, depth = 1700, aside, className, style, ...props }: DeepShaftProps) {
  const sorted = [...data].sort((a, b) => a.value - b.value);
  const max = sorted.at(-1)?.value || 1;
  let free = 0;
  const finds = sorted.map((item) => {
    const at = (item.value / max) * depth;
    const label_ = Math.max(free + ROOM / 2, at);
    free = label_ + ROOM / 2;
    return { ...item, at, text: label_ };
  });
  const every = 10 ** Math.floor(Math.log10(max / 2));
  const marks = Array.from({ length: Math.floor(max / (every / 2)) + 1 }, (_, index) => (index * every) / 2);
  return (
    <>
      <Style name="deep-shaft">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-deep-shaft', className)} style={{ ...vars({ '--h': `${depth}px`, '--max': Math.round(max) }), ...style }}>
        <p className="sp-deep-shaft-title">{label}</p>
        <p className="sp-deep-shaft-note">
          One scale all the way down, in {unit}. Scroll to go deeper.
        </p>
        <div className="sp-deep-shaft-mine">
          <div className="sp-deep-shaft-hole" aria-hidden="true" />
          <div className="sp-deep-shaft-mouth" aria-hidden="true" />
          {marks.map((value) => (
            <span key={value} className="sp-deep-shaft-mark" style={{ top: (value / max) * depth }} aria-hidden="true">
              {formatNumber(value)}
            </span>
          ))}
          {finds.map(({ name, at }) => (
            <i key={name} className="sp-deep-shaft-seam" style={{ top: at }} aria-hidden="true" />
          ))}
          <svg className="sp-deep-shaft-wires" width="30" height={depth} aria-hidden="true">
            {finds.map(({ name, at, text }) => (
              <path key={name} d={`M0 ${at.toFixed(1)}H6L22 ${text.toFixed(1)}H28`} />
            ))}
          </svg>
          {aside && (
            <p className="sp-deep-shaft-aside" style={{ top: depth * 0.55 }}>
              {aside}
            </p>
          )}
          <ol className="sp-deep-shaft-list">
            {finds.map(({ name, value, text }) => (
              <li key={name} className="sp-deep-shaft-find" style={{ top: text }}>
                <b>{formatNumber(value)}</b>
                <span>{name}</span>
              </li>
            ))}
          </ol>
          <div className="sp-deep-shaft-ride" aria-hidden="true">
            <div className="sp-deep-shaft-cage">
              <span className="sp-deep-shaft-car">
                <i />
                <i />
                <i />
              </span>
            </div>
          </div>
        </div>
      </figure>
    </>
  );
}
