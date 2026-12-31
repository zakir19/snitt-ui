'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const me = '.sp-ring-mandrel-size';
// The cone, in the drawing: its two ends and its half height at each.
const [FROM, TO, THIN, THICK, AXIS] = [16, 250, 9, 38, 66];
const [FIRST, LAST] = [44, 68];

/** Where a ring of a size stops, and how big it is there. */
function fits(size: number): { x: number; r: number } {
  const x = 44 + ((size - FIRST) / (LAST - FIRST)) * 184;
  return { x, r: THIN + ((x - FROM) / (TO - FROM)) * (THICK - THIN) };
}

// lint-ok: physical - a tool on a bench, the same way round in both directions
const css = `
${me}{display:grid;gap:6px;width:288px;text-align:center}
${me}-label{font-size:14px;font-weight:650}
${me}-read{translate:var(--x) 0;transition:translate var(--sp-settle)}
${me} ${me}-read text{fill:var(--sp-ink);font-size:30px;font-weight:750}
${me} svg{overflow:visible;direction:ltr}
${me}-ring{translate:var(--x) 0;transition:translate var(--sp-settle)}
${me}-gem{translate:var(--x) var(--y);transition:translate var(--sp-settle)}
${me}-ring>g{scale:1 var(--s);transform-origin:0 ${AXIS}px;transition:scale var(--sp-settle)}
${me}-ring path{fill:none;stroke-linecap:round;vector-effect:non-scaling-stroke}
${me} text{fill:var(--sp-quiet);font-size:12px;font-variant-numeric:tabular-nums;transition:fill 150ms}
${me} text[data-on]{fill:var(--sp-ink);font-weight:750}
${me} input{width:100%;height:44px;appearance:none;background:none;cursor:grab;direction:ltr}
${me} input:active{cursor:grabbing}
${me} input::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:var(--sp-soft);box-shadow:inset 0 0 0 1px var(--sp-edge)}
${me} input::-moz-range-track{height:6px;border-radius:3px;background:var(--sp-soft);box-shadow:inset 0 0 0 1px var(--sp-edge)}
${me} input::-webkit-slider-thumb{appearance:none;width:26px;height:26px;margin-block-start:-10px;border:7px solid var(--sp-tone);border-radius:50%;background:var(--sp-card)}
${me} input::-moz-range-thumb{width:12px;height:12px;border:7px solid var(--sp-tone);border-radius:50%;background:var(--sp-card)}
@media (prefers-reduced-motion:reduce){${me}-ring,${me}-ring>g,${me}-read,${me}-gem{transition:none}}
@media (forced-colors:active){${me} svg{forced-color-adjust:auto}${me}-ring path{stroke:Highlight}${me} input::-webkit-slider-runnable-track{border:1px solid CanvasText}${me} input::-webkit-slider-thumb{border-color:Highlight}}
`;

export interface RingMandrelSizeProps extends Omit<ComponentProps<'input'>, 'type' | 'value' | 'defaultValue' | 'min' | 'max'> {
  /** What is being sized. Names the slider. */
  label?: string;
  /** Size at the start, 44 to 68: the inside of the ring around, in millimetres. */
  defaultValue?: number;
  /** Called with the new size. */
  onValueChange?: (size: number) => void;
}

/**
 * A ring size slider as a jeweller's mandrel. The ring slides along the tapered
 * cone to where it fits, flexes once, and the size is read off the mark.
 */
export function RingMandrelSize({ label = 'Ring size', defaultValue = 52, onValueChange, className, onChange, ...props }: RingMandrelSizeProps) {
  const [size, setSize] = useState(Math.min(LAST, Math.max(FIRST, Math.round(defaultValue))));
  const flex = useRef<SVGGElement>(null);
  const { x, r } = fits(size);
  // Drawn once at the size of the middle of the cone, then only stretched.
  const rest = 24;

  const set = (next: number): void => {
    const way = Math.sign(next - size);
    setSize(next);
    onValueChange?.(next);
    // It leans while it travels, then gives once where it stops.
    animate(flex.current, { rotate: ['0deg', `${way * 9}deg`, `${way * -4}deg`, '0deg'], scale: ['1 1', '1 1', '.82 1.08', '1 1'], offset: [0, 0.35, 0.68, 1] }, { duration: 520, easing: 'ease-in-out' });
  };
  const half = (side: 0 | 1): string => `M0 ${AXIS - rest}A10 ${rest} 0 0 ${side} 0 ${AXIS + rest}`;
  const ring = (side: 0 | 1) => (
    <g className="sp-ring-mandrel-size-ring" style={vars({ '--x': `${x}px`, '--s': (r + 4) / rest })}>
      <g>
        <path d={half(side)} stroke="var(--sp-ink)" strokeWidth="11" />
        <path d={half(side)} stroke="var(--sp-tone)" strokeWidth="7" />
        {side === 1 && <path d={half(side)} stroke="#fff" strokeWidth="1.500" opacity=".55" />}
      </g>
    </g>
  );

  return (
    <>
      <Style name="ring-mandrel-size">{css}</Style>
      <div className={classes('sp sp-ring-mandrel-size', className)}>
        <span className="sp-ring-mandrel-size-label" aria-hidden="true">
          {label}
        </span>
        <svg viewBox="0 -24 288 154" width="288" height="154" aria-hidden="true">
          <g className="sp-ring-mandrel-size-read" style={vars({ '--x': `${x}px` })}>
            <text y="-2" textAnchor="middle">
              {size}
            </text>
          </g>
          {ring(0)}
          <path d={`M${FROM} ${AXIS - THIN}L${TO} ${AXIS - THICK}V${AXIS + THICK}L${FROM} ${AXIS + THIN}Q4 ${AXIS} ${FROM} ${AXIS - THIN}Z`} fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="2" strokeLinejoin="round" />
          <path d={`M10 ${AXIS + 2}L${TO - 1} ${AXIS + 8}V${AXIS + THICK - 1}L${FROM} ${AXIS + THIN - 1}Z`} fill="var(--sp-line)" />
          <path d={`M${FROM} ${AXIS - 3}L${TO} ${AXIS - 18}`} stroke="#fff" strokeOpacity=".4" strokeWidth="6" strokeLinecap="round" />
          <rect x={TO} y={AXIS - 13} width="36" height="26" rx="5" fill="var(--sp-ink)" />
          {Array.from({ length: (LAST - FIRST) / 2 + 1 }, (_, index) => {
            const mark = FIRST + index * 2;
            const at = fits(mark);
            return <path key={mark} d={`M${at.x} ${(AXIS + at.r - (index % 2 ? 5 : 10)).toFixed(1)}V${(AXIS + at.r - 1).toFixed(1)}`} stroke="var(--sp-ink)" strokeWidth="1.500" />;
          })}
          {[44, 48, 52, 56, 60, 64, 68].map((mark) => (
            <text key={mark} x={fits(mark).x} y="124" textAnchor="middle" data-on={Math.abs(size - mark) < 2 || undefined}>
              {mark}
            </text>
          ))}
          <g ref={flex} style={{ transformOrigin: `${x}px ${AXIS}px` }}>
            {ring(1)}
            <g className="sp-ring-mandrel-size-gem" style={vars({ '--x': `${x}px`, '--y': `${(AXIS - r - 8).toFixed(1)}px` })} stroke="var(--sp-ink)" strokeWidth="1.5" strokeLinejoin="round">
              <path d="M0 3L-11 -8L-6 -14H6L11 -8Z" fill="var(--sp-card)" />
              <path d="M-11 -8H11M-6 -14L-3 -8L0 3L3 -8L6 -14" fill="none" />
            </g>
          </g>
        </svg>
        <input
          {...props}
          type="range"
          aria-label={label}
          min={FIRST}
          max={LAST}
          value={size}
          onChange={(event) => {
            onChange?.(event);
            set(Number(event.target.value));
          }}
        />
      </div>
    </>
  );
}
