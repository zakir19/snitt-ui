'use client';

import { useRef, type ComponentProps, type ReactNode } from 'react';
import { useFrame } from '../kit/live.ts';
import { Style, classes } from '../kit/style.tsx';

const me = '.sp-dynamo-wheel-switch';
const on = `${me}:has(input:checked)`;

// lint-ok: physical - a bicycle is drawn the same way round in both directions
const css = `
${me}{--rubber:light-dark(oklch(.29 .012 260),oklch(.5 .012 260));--light:light-dark(oklch(.83 .16 82),oklch(.89 .15 92));display:inline-grid;justify-items:center;gap:10px;width:min(100%,340px);font-weight:600}
${me}-view{position:relative;display:block;width:100%;direction:ltr}
${me}-view input{position:absolute;inset:0;width:100%;height:100%;opacity:0}
${me}-view:has(:focus-visible){outline:2px solid var(--sp-ring);outline-offset:3px;border-radius:10px}
${me} svg{width:100%;height:auto;overflow:hidden;pointer-events:none}
${me}-wheel{transform-origin:254px 114px;animation:sp-dynamo-wheel-switch-turn 4s linear infinite}
${me}-arm{rotate:-30deg;transition:rotate var(--sp-move)}
${on} ${me}-arm{rotate:0deg}
${me}-glow{opacity:0;transition:opacity 180ms}
${on} ${me}-glow{opacity:1;animation:sp-dynamo-wheel-switch-light 800ms 260ms backwards}
${me}-state{color:var(--sp-quiet);font-weight:500}
${me}-state::after{content:attr(data-off)}
${on} ${me}-state::after{content:attr(data-on)}
@keyframes sp-dynamo-wheel-switch-turn{to{rotate:360deg}}
@keyframes sp-dynamo-wheel-switch-light{0%{opacity:0}20%{opacity:.8}36%,55%{opacity:.15}100%{opacity:1}}
@media (prefers-reduced-motion:reduce){${me}-wheel{animation:none}${me}-arm{transition:none}${on} ${me}-glow{animation:none}}
@media (forced-colors:active){${me} svg{forced-color-adjust:auto}${me}-glow{fill:Highlight;forced-color-adjust:none}}
`;

export interface DynamoWheelSwitchProps extends Omit<ComponentProps<'input'>, 'type' | 'role' | 'children'> {
  /** What the switch turns on. It is the name of the control. */
  children: ReactNode;
  /** Word shown when the dynamo touches the tyre. */
  onText?: string;
  /** Word shown when it is tipped away. */
  offText?: string;
}

/**
 * A switch like a bicycle dynamo. It tips against the spinning tyre, the roller
 * picks up speed, and the lamp flickers once and holds.
 */
export function DynamoWheelSwitch({ children, onText = 'On', offText = 'Off', className, ...props }: DynamoWheelSwitchProps) {
  const root = useRef<HTMLLabelElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const roller = useRef<SVGGElement>(null);
  const run = useRef({ speed: 0, angle: 0, since: 0 });

  // The roller has weight: it catches up after touching and coasts after leaving.
  const wake = useFrame(root, ({ delta, still }) => {
    const state = run.current;
    const touching = input.current?.checked ?? false;
    state.since = touching ? state.since + delta : 0;
    const target = touching && state.since > 0.16 ? 620 : 0;
    state.speed += (target - state.speed) * Math.min(1, delta * (touching ? 4 : 1.3));
    state.angle = (state.angle + state.speed * delta) % 360;
    if (!still) roller.current?.setAttribute('transform', `rotate(${state.angle} 0 -72)`);
    return touching || state.speed > 4;
  });

  return (
    <>
      <Style name="dynamo-wheel-switch">{css}</Style>
      <label ref={root} className={classes('sp sp-dynamo-wheel-switch', className)}>
        <span className="sp-dynamo-wheel-switch-view">
          <input
            {...props}
            ref={input}
            type="checkbox"
            role="switch"
            onChange={(event) => {
              props.onChange?.(event);
              wake();
            }}
          />
          <svg viewBox="0 0 366 228" aria-hidden="true" fill="none" strokeLinecap="round">
            <path className="sp-dynamo-wheel-switch-glow" d="M36 62 L0 34 V132 L36 98 Z" fill="var(--light)" fillOpacity=".3" />
            <g className="sp-dynamo-wheel-switch-wheel">
              <circle cx="254" cy="114" r="98" stroke="var(--rubber)" strokeWidth="17" />
              <circle cx="254" cy="114" r="104" stroke="var(--sp-paper)" strokeWidth="5" strokeDasharray="3 10.3" strokeLinecap="butt" opacity=".55" />
              <circle cx="254" cy="114" r="82" stroke="var(--sp-edge)" strokeWidth="6" />
              {[0, 45, 90, 135].map((turn) => (
                <path key={turn} d="M174 114H334" stroke="var(--sp-edge)" strokeWidth="1.5" transform={`rotate(${turn} 254 114)`} />
              ))}
            </g>
            <path d="M254 114 L105 195" stroke="var(--sp-ink)" strokeWidth="9" />
            <circle cx="254" cy="114" r="11" fill="var(--sp-ink)" />
            <path d="M99 192 C58 212 74 140 76 96" stroke="var(--sp-ink)" strokeWidth="2.5" />
            <g transform="translate(105 195)">
              <g className="sp-dynamo-wheel-switch-arm">
                <g transform="rotate(27)">
                  <rect x="-4" y="-66" width="8" height="16" fill="var(--sp-edge)" />
                  <rect x="-17" y="-58" width="34" height="52" rx="12" fill="var(--sp-tone)" />
                  <path d="M-8 -48 V-18" stroke="var(--sp-on-tone)" strokeWidth="3" opacity=".6" />
                  <g ref={roller}>
                    <circle cx="0" cy="-72" r="13" fill="var(--sp-ink)" />
                    <path d="M0 -83V-61 M-9.5 -77.5L9.5 -66.5 M-9.5 -66.5L9.5 -77.5" stroke="var(--sp-paper)" strokeWidth="2" />
                    <circle cx="0" cy="-72" r="4" fill="var(--sp-edge)" />
                  </g>
                </g>
              </g>
              <circle r="8" fill="var(--sp-ink)" />
              <circle r="3" fill="var(--sp-paper)" />
            </g>
            <path d="M42 56 C74 54 96 66 96 80 C96 94 74 106 42 104 Z" fill="var(--sp-ink)" />
            <path d="M78 92 v16" stroke="var(--sp-ink)" strokeWidth="7" />
            <ellipse cx="40" cy="80" rx="9" ry="25" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="4" />
            <ellipse className="sp-dynamo-wheel-switch-glow" cx="40" cy="80" rx="7" ry="23" fill="var(--light)" />
          </svg>
        </span>
        <span>
          {children} <span className="sp-dynamo-wheel-switch-state" data-on={onText} data-off={offText} aria-hidden="true" />
        </span>
      </label>
    </>
  );
}
