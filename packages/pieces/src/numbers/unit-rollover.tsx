'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame, useSeen } from '../kit/live.ts';
import { formatNumber } from '../kit/scale.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-unit-rollover{display:grid;gap:12px;width:min(100%,420px)}
.sp-unit-rollover-sum{display:flex;align-items:baseline;gap:.22em;font-size:52px;font-weight:750;letter-spacing:-.045em;line-height:1;font-variant-numeric:tabular-nums}
.sp-unit-rollover-unit{font-size:.5em;letter-spacing:-.02em;color:var(--sp-quiet)}
.sp-unit-rollover-road{display:flex;gap:3px;height:34px}
.sp-unit-rollover-big{flex:0 0 calc((100% - 3px*var(--most))/(var(--most) + 1));display:grid;place-items:center;border-radius:6px;background:var(--sp-tone);color:var(--sp-on-tone);font-size:13px;font-weight:700;overflow:clip;white-space:nowrap}
.sp-unit-rollover-big[data-new]{transform-origin:0 50%;animation:sp-unit-rollover-in var(--sp-pop) backwards}
[dir=rtl] .sp-unit-rollover-big[data-new]{transform-origin:100% 50%}
@keyframes sp-unit-rollover-in{0%{scale:1.5 .8}}
.sp-unit-rollover-small{flex:0 0 calc((100% - 3px*var(--most))/(var(--most) + 1));display:grid;grid-template-columns:repeat(10,1fr);gap:1.5px}
.sp-unit-rollover-small i{border-radius:2px;background:var(--sp-ink);transform-origin:50% 100%;scale:1 var(--full);transition:scale 90ms linear}
.sp-unit-rollover p{font-size:15px;color:var(--sp-quiet)}
@media (prefers-reduced-motion:reduce){.sp-unit-rollover-big[data-new]{animation:none}.sp-unit-rollover-small i{transition:none}}
@media (forced-colors:active){.sp-unit-rollover-big{border:1px solid}.sp-unit-rollover-small i{background:CanvasText}}
`;

export interface UnitRolloverProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How far it is, in metres. */
  metres: number;
  /** What was measured. */
  label: string;
  /** Seconds it takes to get there. */
  lasts?: number;
}

/** A distance that grows in blocks of a hundred metres. When ten are full they are squeezed into one kilometre, the unit changes, and counting goes on. */
export function UnitRollover({ metres, label, lasts = 4, className, ...props }: UnitRolloverProps) {
  const root = useRef<HTMLDivElement>(null);
  const hasBeenSeen = useSeen(root);
  // The server sends the whole distance. Counting starts when somebody is there to see it.
  const [at, setAt] = useState(metres);
  const began = useRef<number | null>(null);
  useFrame(
    root,
    ({ time, still }) => {
      if (still) return void setAt(metres);
      began.current ??= time;
      const part = Math.min(1, (time - began.current) / lasts);
      // A steady walk that slows down for the last few steps.
      setAt(Math.round(metres * (part < 0.8 ? part * 1.12 : 1 - 0.104 * ((1 - part) / 0.2) ** 1.6)));
      if (part === 1) return false;
    },
    { active: hasBeenSeen },
  );
  const [big, rest] = [Math.floor(at / 1000), at % 1000];
  const most = Math.max(1, Math.floor(metres / 1000));
  const inKilometres = at >= 1000;
  const shown = inKilometres ? formatNumber(at / 1000, { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : String(at);
  return (
    <>
      <Style name="unit-rollover">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-unit-rollover', className)}>
        <div className="sp-unit-rollover-sum" aria-hidden="true">
          {shown}
          <span className="sp-unit-rollover-unit">{inKilometres ? 'km' : 'm'}</span>
        </div>
        <div className="sp-unit-rollover-road" aria-hidden="true" style={vars({ '--most': most })}>
          {Array.from({ length: big }, (_, index) => (
            <span key={index} className="sp-unit-rollover-big" data-new={at < metres && index === big - 1 ? '' : undefined}>
              1 km
            </span>
          ))}
          <span className="sp-unit-rollover-small">
            {Array.from({ length: 10 }, (_, index) => (
              <i key={index} style={vars({ '--full': Math.max(0, Math.min(1, rest / 100 - index)).toFixed(2) })} />
            ))}
          </span>
        </div>
        <p>
          {label}
          <span className="sp-sr">: {metres >= 1000 ? `${formatNumber(metres / 1000, { maximumFractionDigits: 1 })} km` : `${metres} m`}</span>
        </p>
      </div>
    </>
  );
}
