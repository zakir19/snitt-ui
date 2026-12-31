'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { useFrame } from '../kit/live.ts';
import { noise } from '../kit/random.ts';
import { createSpring } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

/** How far the needle swings, in degrees either side of straight up. */
const SWING = 46;
/** Where on the scale, from 0 to 1, the needle comes to lean on the pin. */
const PINNED = 0.27;

const css = `
.sp-vu-needle-button{position:relative;display:inline-grid;justify-items:center;min-width:200px;padding:10px 10px 44px;border:1.5px solid var(--sp-edge);border-radius:20px;background:var(--sp-card);color:var(--sp-ink);font-size:16px;font-weight:650;transition:scale var(--sp-press)}
.sp-vu-needle-button:has(:active){scale:.97}
.sp-vu-needle-button button{position:absolute;inset:-1.5px;display:grid;align-items:end;justify-items:center;padding-bottom:12px;border-radius:20px}
.sp-vu-needle-button svg{width:178px;height:104px;direction:ltr;border-radius:12px;background:var(--sp-soft)}
.sp-vu-needle-button-scale{fill:none;stroke:var(--sp-ink);stroke-width:2}
.sp-vu-needle-button-hot{fill:none;stroke:var(--sp-bad);stroke-width:5}
.sp-vu-needle-button text{fill:var(--sp-ink);font-size:12px;font-weight:600;text-anchor:middle}
.sp-vu-needle-button-needle{transform-origin:89px 106px;rotate:-${SWING}deg}
.sp-vu-needle-button-needle path{stroke:var(--sp-ink);stroke-width:2.5;stroke-linecap:round}
.sp-vu-needle-button-pin{translate:0 -74px;opacity:0;transition:translate 150ms ease-in,opacity 100ms 60ms}
.sp-vu-needle-button-pin path{stroke:var(--sp-bad);stroke-width:4;stroke-linecap:round}
.sp-vu-needle-button-pin circle{fill:var(--sp-bad)}
.sp-vu-needle-button[data-muted] .sp-vu-needle-button-pin{translate:0 0;opacity:1;transition:translate 200ms cubic-bezier(.5,0,.6,1.5),opacity 60ms}
.sp-vu-needle-button-words{display:grid;justify-items:center}
.sp-vu-needle-button-words span{grid-area:1/1;transition:opacity 140ms,translate var(--sp-press),visibility 140ms}
.sp-vu-needle-button-words span+span{visibility:hidden;opacity:0;translate:0 6px;color:var(--sp-bad-ink)}
.sp-vu-needle-button[data-muted] .sp-vu-needle-button-words span{visibility:hidden;opacity:0;translate:0 -6px}
.sp-vu-needle-button[data-muted] .sp-vu-needle-button-words span+span{visibility:visible;opacity:1;translate:0 0;transition:opacity 140ms 90ms,translate var(--sp-press) 90ms}
@media (prefers-reduced-motion:reduce){.sp-vu-needle-button,.sp-vu-needle-button-pin,.sp-vu-needle-button[data-muted] .sp-vu-needle-button-pin,.sp-vu-needle-button-words span{transition:none}}
@media (forced-colors:active){.sp-vu-needle-button-needle path,.sp-vu-needle-button-scale{stroke:CanvasText}.sp-vu-needle-button text{fill:CanvasText}}
`;

/** A spot on the dial, `turn` degrees from straight up. */
const spot = (turn: number, radius: number): string => {
  const angle = ((turn - 90) * Math.PI) / 180;
  return `${(89 + Math.cos(angle) * radius).toFixed(1)} ${(106 + Math.sin(angle) * radius).toFixed(1)}`;
};
const arc = (from: number, to: number, radius: number): string => `M${spot(from, radius)}A${radius} ${radius} 0 0 1 ${spot(to, radius)}`;

/** Speech without a microphone: syllables inside words inside sentences. */
const chatter = (time: number): number => (noise(time * 0.8, 9) > 0.22 ? 0.2 + noise(time * 6.5, 3) * 0.85 : 0.1);

export interface VuNeedleButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** How loud the voice is now, from 0 to 1. Leave it out to show made-up speech. */
  level?: number;
  /** What the button says while the microphone is on. */
  label?: string;
  /** What it says while muted. */
  mutedLabel?: string;
  /** Called after each press. */
  onMutedChange?: (muted: boolean) => void;
}

/**
 * A microphone button with a level meter. The needle swings with the voice.
 * Muting drops a pin across the dial and the needle lies still against its stop.
 */
export function VuNeedleButton({ level, label = 'Mute microphone', mutedLabel = 'Unmute microphone', onMutedChange, onClick, className, type = 'button', ...props }: VuNeedleButtonProps) {
  const [muted, setMuted] = useState(false);
  const root = useRef<HTMLSpanElement>(null);
  const needle = useRef<SVGGElement>(null);
  // A real needle has weight: it is quick up, passes the mark a little and falls back.
  const [swing] = useState(() => createSpring(0, { bounce: 0.3, duration: 260 }));

  const wake = useFrame(
    root,
    ({ time, delta, still }) => {
      // A needle that was lower than the pin when it dropped is nudged up onto it.
      const under = muted && swing.value < PINNED - 0.05;
      swing.target = muted ? (under ? PINNED : 0) : Math.min(1.04, Math.max(0, level ?? (still ? 0.62 : chatter(time))));
      let value = swing.step({ delta, still: still && !muted });
      // The pin is solid: the needle falls against it, knocks once or twice and lies there.
      let rests = false;
      if (muted && !under && value <= PINNED) {
        value = swing.value = PINNED;
        rests = still || Math.abs(swing.speed) < 1.6;
        swing.speed = rests ? 0 : -swing.speed * 0.4;
      }
      if (needle.current) needle.current.style.rotate = `${Math.max(-SWING - 3, (value * 2 - 1) * SWING)}deg`;
      return !rests;
    },
    { still: 1 },
  );

  return (
    <>
      <Style name="vu-needle-button">{css}</Style>
      <span ref={root} className={classes('sp sp-vu-needle-button', className)} data-muted={muted || undefined}>
        <svg viewBox="0 0 178 104" aria-hidden="true">
          <path className="sp-vu-needle-button-scale" d={arc(-SWING, SWING, 76) + [-46, -23, 0, 23, 46].map((turn) => `M${spot(turn, 76)}L${spot(turn, 85)}`).join('')} />
          <path className="sp-vu-needle-button-hot" d={arc(23, SWING, 80)} />
          <text x="30" y="35">
            −20
          </text>
          <text x="148" y="35">
            +3
          </text>
          <text x="89" y="74">
            VU
          </text>
          <g ref={needle} className="sp-vu-needle-button-needle">
            <path d="M89 106V26" />
          </g>
          <circle cx="89" cy="106" r="14" fill="var(--sp-ink)" />
          <g className="sp-vu-needle-button-pin">
            <path d="M52 22V66" />
            <circle cx="52" cy="19" r="7" />
          </g>
        </svg>
        <button
          {...props}
          type={type}
          onClick={(event) => {
            onClick?.(event);
            setMuted(!muted);
            onMutedChange?.(!muted);
            wake();
          }}
        >
          <span className="sp-vu-needle-button-words">
            <span>{label}</span>
            <span>{mutedLabel}</span>
          </span>
        </button>
      </span>
    </>
  );
}
