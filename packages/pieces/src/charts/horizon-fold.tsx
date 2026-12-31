import type { ComponentProps } from 'react';
import { formatNumber, nice, extent } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** Height of one band, and of one row once everything is folded, in pixels. */
const BAND = 68;
const ROW = 30;
const TALL = BAND * 4;

/** Each band comes down with every crease below it: the top one three times, the next twice, then once. */
const fold = (band: number): string => {
  const steps = [
    [6, 20],
    [24, 38],
    [42, 56],
  ].slice(3 - band);
  const at = (down: number): string => `translate:0 ${-(band - down) * BAND}px`;
  return `@keyframes sp-horizon-fold-${band}{0%{${at(0)}}${steps.map(([from, to], index) => `${from}%{${at(index)}}${to}%{${at(index + 1)}}`).join('')}100%{${at(band)}}}`;
};

// lint-ok: physical - the drawing reads left to right, so it keeps to one side of the names
const css = `
.sp-horizon-fold{position:relative;width:100%;margin:0;color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-horizon-fold-stage{position:relative;padding-top:6px}
.sp-horizon-fold-title{margin:0;font-size:17px;font-weight:700;line-height:1.3}
.sp-horizon-fold-key{display:flex;align-items:center;gap:8px;margin:4px 0 14px;font-size:12px;color:var(--sp-quiet)}
.sp-horizon-fold-key i{display:inline-block;width:14px;height:10px;background:color-mix(in oklab,var(--sp-1) var(--mix),var(--sp-card))}
.sp-horizon-fold-key span{display:inline-flex;gap:1px}
.sp-horizon-fold-rows{position:relative;height:${ROW * 10}px}
.sp-horizon-fold-row{position:absolute;inset-inline:0;top:calc(var(--i)*${ROW}px);height:${ROW}px}
.sp-horizon-fold-name{position:absolute;bottom:0;inset-inline-start:0;width:64px;font-size:13px;line-height:${ROW}px}
.sp-horizon-fold-row svg{position:absolute;bottom:1px;left:72px;width:calc(100% - 72px);height:${TALL - 2}px;overflow:visible;transform-origin:50% 100%;scale:1 ${ROW / BAND};direction:ltr}
[dir=rtl] .sp-horizon-fold-row svg{left:0}
.sp-horizon-fold-floor{position:absolute;bottom:0;inset-inline:72px 0;height:1px;background:var(--sp-edge)}
.sp-horizon-fold-crease{stroke:var(--sp-ink);stroke-width:1;stroke-dasharray:5 4;vector-effect:non-scaling-stroke;opacity:0}
.sp-horizon-fold-mark{font-size:12px;position:absolute;inset-inline-start:0;bottom:calc(var(--k)*${BAND}px - 8px);color:var(--sp-quiet);opacity:0}
.sp-horizon-fold-row path{stroke:none;fill:color-mix(in oklab,var(--sp-1) var(--mix),var(--sp-card))}
@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
.sp-horizon-fold{height:${ROW * 10 + 76 + 800}px;view-timeline:--sp-horizon-fold block}
.sp-horizon-fold-stage{position:sticky;top:0}
.sp-horizon-fold :is(.sp-horizon-fold-svg,.sp-horizon-fold-floor,.sp-horizon-fold-band,.sp-horizon-fold-crease,.sp-horizon-fold-mark,.sp-horizon-fold-row,.sp-horizon-fold-name){animation:linear both;animation-timeline:--sp-horizon-fold;animation-range:contain}
.sp-horizon-fold .sp-horizon-fold-band[data-band='1']{animation-name:sp-horizon-fold-1}
.sp-horizon-fold .sp-horizon-fold-band[data-band='2']{animation-name:sp-horizon-fold-2}
.sp-horizon-fold .sp-horizon-fold-band[data-band='3']{animation-name:sp-horizon-fold-3}
.sp-horizon-fold .sp-horizon-fold-crease,.sp-horizon-fold .sp-horizon-fold-mark{animation-name:sp-horizon-fold-guide}
.sp-horizon-fold .sp-horizon-fold-row:first-child svg{animation-name:sp-horizon-fold-shrink}
.sp-horizon-fold .sp-horizon-fold-row:first-child :is(.sp-horizon-fold-name,.sp-horizon-fold-floor){animation-name:sp-horizon-fold-name}
.sp-horizon-fold .sp-horizon-fold-row:not(:first-child){animation-name:sp-horizon-fold-arrive;animation-timing-function:ease-out}
}}
${fold(1)}${fold(2)}${fold(3)}
@keyframes sp-horizon-fold-guide{0%,56%{opacity:.55}64%,100%{opacity:0}}
@keyframes sp-horizon-fold-shrink{0%,58%{translate:0 ${TALL - ROW}px;scale:1 1}72%,100%{translate:0 0;scale:1 ${ROW / BAND}}}
@keyframes sp-horizon-fold-name{0%,58%{translate:0 ${TALL - ROW}px}72%,100%{translate:0 0}}
@keyframes sp-horizon-fold-arrive{0%,70%{opacity:0;translate:0 34px}92%,100%{opacity:1;translate:0 0}}
@media (forced-colors:active){.sp-horizon-fold-row path{fill:CanvasText;opacity:.4}}
`;

export interface HorizonFoldProps extends Omit<ComponentProps<'figure'>, 'children'> {
  /** What the rows show. */
  label: string;
  /** What a value counts, such as “orders”. */
  unit: string;
  /** Up to ten rows over the same steps. The first is the one that starts tall. */
  data: readonly { name: string; values: readonly number[] }[];
}

/** A tall area chart creases at set heights and folds down behind its floor as you scroll, until ten rows fit where one stood. */
export function HorizonFold({ label, unit, data, className, ...props }: HorizonFoldProps) {
  const top = nice([0, extent(data.flatMap(({ values }) => values))[1]], { count: 4, zero: true })[1];
  const each = top / 4;
  /** One band of one row: what lies between `band` and `band + 1` quarters, drawn on the floor. */
  const area = (values: readonly number[], band: number): string => {
    const steps = (values.length - 1) * 8;
    const points = Array.from({ length: steps + 1 }, (_, index) => {
      const at = index / 8;
      const from = values[Math.floor(at)] ?? 0;
      const value = from + ((values[Math.ceil(at)] ?? from) - from) * (at % 1);
      const height = Math.max(0, Math.min(1, value / each - band)) * BAND;
      return `L${((index / steps) * 100).toFixed(2)} ${(TALL - height).toFixed(2)}`;
    });
    return `M0 ${TALL}${points.join('')}L100 ${TALL}Z`;
  };
  const mix = [30, 52, 76, 100];
  return (
    <>
      <Style name="horizon-fold">{css}</Style>
      <figure aria-label={label} {...props} className={classes('sp sp-horizon-fold', className)}>
        <div className="sp-horizon-fold-stage">
          <p className="sp-horizon-fold-title">{label}</p>
          <p className="sp-horizon-fold-key">
            <span aria-hidden="true">
              {mix.map((share) => (
                <i key={share} style={vars({ '--mix': `${share}%` })} />
              ))}
            </span>
            Each step in shade is {formatNumber(each)} {unit} more
          </p>
          <div className="sp-horizon-fold-rows" aria-hidden="true">
            {data.slice(0, 10).map(({ name, values }, row) => (
              <div key={name} className="sp-horizon-fold-row" style={vars({ '--i': row })}>
                <span className="sp-horizon-fold-floor" />
                <span className="sp-horizon-fold-name">{name}</span>
                <svg className="sp-horizon-fold-svg" viewBox={`0 0 100 ${TALL}`} preserveAspectRatio="none">
                  {mix.map((share, band) => (
                    <g key={share} className="sp-horizon-fold-band" data-band={band}>
                      <path d={area(values, band)} style={vars({ '--mix': `${share}%` })} />
                    </g>
                  ))}
                  {row === 0 && [1, 2, 3].map((crease) => <line key={crease} className="sp-horizon-fold-crease" x1="0" x2="100" y1={TALL - crease * BAND} y2={TALL - crease * BAND} />)}
                </svg>
              </div>
            ))}
          </div>
        </div>
        <div className="sp-sr">
          <table>
            <caption>{label}</caption>
            <tbody>
              {data.map(({ name, values }) => (
                <tr key={name}>
                  <th scope="row">{name}</th>
                  {values.map((value, index) => (
                    <td key={index}>{value}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </figure>
    </>
  );
}
