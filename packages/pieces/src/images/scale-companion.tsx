'use client';

import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const WHO = {
  bottle: {
    width: 8,
    height: 27,
    path: 'M2.8 0.4h2.4v2.4h-0.4v2.4c0 1.8 3 2.6 3 5.8v14.6c0 0.6-0.4 1-1 1h-5.6c-0.6 0-1-0.4-1-1V11c0-3.2 3-4 3-5.800V2.8h-0.4zM0.2 14h7.600M0.2 21h7.600',
  },
  hand: {
    width: 11,
    height: 19,
    path: 'M3.2 19l-0.2-3.5c-0.8-1.200-2.200-3.600-2.700-5.400-0.3-1.100 0.9-1.600 1.500-0.700l1.100 2V3.200c0-1.200 1.6-1.200 1.7 0l0.200 5.800 0.200-7.600c0.1-1.3 1.800-1.3 1.800 0l0.100 7.600 0.600-6.700c0.2-1.200 1.7-1.100 1.7 0.100l-0.2 7 1-4.600c0.3-1.1 1.6-0.8 1.500 0.4l-0.6 6.3c-0.2 2.400-0.6 3.200-1.500 4.200L9 19',
  },
  person: {
    width: 48,
    height: 175,
    path: 'M24 1.5c5.5 0 8.5 4.5 8.5 10.5S29 24 24 24s-8.500-6-8.500-12S18.500 1.500 24 1.500zM20.5 27h7c0 4 2.500 5.5 6.500 6.500 6 1.500 8.500 5 9 11L45 68l2 24c2 3 1.500 10-1 12s-3.500-1-3.500-5l-.5-6-3.5-23-2.500-17-1.500 17c-.5 6 1.5 12 2 20l-1 38-1 36c1 4 5 5 5 8 0 2-2 2.500-4 2.500h-7v-9.500l-1-35-2-34h-2l-2 34-1 35v9.500h-7c-2 0-4-.5-4-2.500 0-3 4-4 5-8l-1-36-1-38c.5-8 2.500-14 2-20l-1.500-17L9.500 70 6 93l-.5 6c0 4-1 7-3.500 5s-3-9-1-12l2-24 2-23.500c.5-6 3-9.500 9-11 4-1 6.500-2.500 6.500-6.500z',
  },
} as const;

type Who = keyof typeof WHO;
type Choice = Who | 'none';

const CHOICES: readonly Choice[] = ['none', 'bottle', 'hand', 'person'];
const FLOOR = 262;

const css = `
.sp-scale-companion{display:grid;gap:10px;width:min(100%,360px);padding:10px;border-radius:14px;background:var(--sp-card);color:var(--sp-ink)}
.sp-scale-companion-stage{width:100%;height:auto;overflow:hidden;border-radius:8px;background:var(--sp-soft)}
.sp-scale-companion-move{transition:transform var(--sp-settle),translate var(--sp-settle),opacity 260ms}
.sp-scale-companion-away{opacity:0;transition:transform 260ms var(--sp-both),translate 260ms var(--sp-both),opacity 200ms 60ms}
.sp-scale-companion-line{fill:var(--sp-card);stroke:var(--sp-ink);stroke-width:1.8;stroke-linejoin:round;stroke-linecap:round}
.sp-scale-companion-rule{stroke:var(--sp-edge);stroke-width:1.5}
.sp-scale-companion text{fill:var(--sp-quiet);font-size:15px;font-variant-numeric:tabular-nums}
.sp-scale-companion .sp-scale-companion-size{fill:var(--sp-ink);font-size:16px;font-weight:700;text-anchor:middle}
.sp-scale-companion-picks{display:flex;gap:4px;margin:0;border:0;padding:0}
.sp-scale-companion-pick{position:relative;flex:1;display:grid;place-items:center;min-height:40px;border-radius:8px;background:var(--sp-soft);font-size:13px;font-weight:600;transition:scale var(--sp-press),background-color 160ms,color 160ms}
.sp-scale-companion-pick:active{scale:.95}
.sp-scale-companion-pick input{position:absolute;inset:0;opacity:0;cursor:pointer}
.sp-scale-companion-pick:has(:checked){background:var(--sp-ink);color:var(--sp-card)}
.sp-scale-companion-pick:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.sp-scale-companion-move{transition:opacity 200ms}}
@media (forced-colors:active){.sp-scale-companion-pick{border:1px solid ButtonText}.sp-scale-companion-pick:has(:checked){border-width:3px}}
`;

export interface ScaleCompanionProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** A drawing of the product that fills its box edge to edge, such as an SVG with a tight viewBox. */
  children: ReactNode;
  /** What the product is called. */
  name: string;
  /** Its real width in centimetres. */
  width: number;
  /** Its real height in centimetres. */
  height: number;
  /** The words on the choices. */
  labels?: Readonly<Record<Choice | 'group', string>>;
}

const WORDS = { group: 'Show next to', none: 'Nothing', bottle: 'Bottle', hand: 'Hand', person: 'Person' } as const;

/** A product drawn at true scale. Pick something you know, and it steps in beside it while the product eases back. */
export function ScaleCompanion({ children, name, width, height, labels = WORDS, className, ...props }: ScaleCompanionProps) {
  const [choice, setChoice] = useState<Choice>('none');
  const group = useId();
  const companion = choice === 'none' ? null : WHO[choice];
  const gap = companion ? 10 : 0;
  const wide = width + gap + (companion?.width ?? 0);
  // Pixels for one centimetre: everything on the stage shares this one number.
  const scale = Math.min(218 / Math.max(height, companion?.height ?? 0), 236 / wide);
  const start = 52 + (296 - wide * scale) / 2;
  const at = (x: number, y: number, size = 1): CSSProperties => ({ transform: `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) scale(${size.toFixed(4)})` });

  return (
    <>
      <Style name="scale-companion">{css}</Style>
      <div {...props} className={classes('sp sp-scale-companion', className)}>
        <svg className="sp-scale-companion-stage" viewBox="0 0 360 290" role="img" aria-label={`${name}, ${width} by ${height} cm${companion ? `, next to a ${labels[choice].toLowerCase()} of ${companion.height} cm` : ''}`} direction="ltr">
          {Array.from({ length: 21 }, (_, step) => {
            const tall = step * 10 * scale;
            const major = step % 5 === 0;
            const shown = tall <= FLOOR - 12 && (major || scale * 10 > 14);
            return (
              <g key={step} className="sp-scale-companion-move" style={{ ...at(8, FLOOR - tall), opacity: tall <= FLOOR - 12 ? 1 : 0 }}>
                <path className="sp-scale-companion-rule" d={major ? 'M0 0h13' : 'M0 0h7'} />
                <text x="17" y="3.5" className="sp-scale-companion-move" style={{ opacity: shown && step ? 1 : 0 }}>
                  {step * 10}
                </text>
              </g>
            );
          })}
          <path className="sp-scale-companion-rule" d={`M8 ${FLOOR}H352`} />
          <g className="sp-scale-companion-move" style={at(start, FLOOR - height * scale, scale)}>
            <svg width={width} height={height} overflow="visible">
              {children}
            </svg>
          </g>
          <text className="sp-scale-companion-size sp-scale-companion-move" style={at(start + (width * scale) / 2, FLOOR + 19)}>
            {height} cm
          </text>
          {(Object.keys(WHO) as Who[]).map((who) => {
            const one = WHO[who];
            const here = who === choice;
            const x = here ? start + (width + gap) * scale : 366;
            const size = here ? scale : Math.min(scale, 218 / one.height);
            return (
              <g key={who} aria-hidden="true">
                <g className={classes('sp-scale-companion-move', !here && 'sp-scale-companion-away')} style={at(x, FLOOR - one.height * size, size)}>
                  <path className="sp-scale-companion-line" d={one.path} vectorEffect="non-scaling-stroke" />
                </g>
                <text className={classes('sp-scale-companion-size sp-scale-companion-move', !here && 'sp-scale-companion-away')} style={at(x + (one.width * size) / 2, FLOOR + 19)}>
                  {one.height} cm
                </text>
              </g>
            );
          })}
        </svg>
        <fieldset className="sp-scale-companion-picks">
          <legend className="sp-sr">{labels.group}</legend>
          {CHOICES.map((value) => (
            <label key={value} className="sp-scale-companion-pick">
              <input type="radio" name={group} checked={choice === value} onChange={() => setChoice(value)} />
              {labels[value]}
            </label>
          ))}
        </fieldset>
      </div>
    </>
  );
}
