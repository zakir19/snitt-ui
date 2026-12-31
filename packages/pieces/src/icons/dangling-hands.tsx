import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** A loose hand swinging about where gravity pulls it: past it, back, past again by less. */
const swing = (periods: number): string =>
  `linear(${Array.from({ length: 41 }, (_, index) => {
    const part = index / 40;
    return index === 40 ? 1 : (1 - Math.exp(-4.2 * part) * Math.cos(part * Math.PI * 2 * periods)).toFixed(3);
  }).join(',')})`;

const css = `
.sp-dangling-hands{display:inline-grid;place-items:center;width:var(--size);height:var(--size);border-radius:50%;background:var(--sp-card);color:var(--sp-ink)}
.sp-dangling-hands svg{width:84%;height:84%;overflow:visible;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.sp-dangling-hands-mark{stroke:var(--sp-edge);stroke-width:2}
.sp-dangling-hands-hour,.sp-dangling-hands-minute{transform-origin:24px 24px;transition:rotate 620ms steps(9,end),translate 120ms}
.sp-dangling-hands-hour{rotate:var(--hour);stroke-width:3.600}
.sp-dangling-hands-minute{rotate:var(--minute);stroke:var(--sp-tone)}
.sp-dangling-hands:is(:hover,:focus-visible) svg{animation:sp-dangling-hands-shake 320ms linear}
.sp-dangling-hands:is(:hover,:focus-visible) .sp-dangling-hands-hour{rotate:var(--hour-loose);translate:0 1px;transition:rotate 1.5s ${swing(2)} 150ms,translate var(--sp-pop) 150ms}
.sp-dangling-hands:is(:hover,:focus-visible) .sp-dangling-hands-minute{rotate:var(--minute-loose);translate:0 1.800px;transition:rotate 2.2s ${swing(2.5)} 230ms,translate var(--sp-pop) 230ms}
@keyframes sp-dangling-hands-shake{15%{rotate:-13deg;translate:-4% 0}35%{rotate:11deg;translate:4% 0}55%{rotate:-7deg;translate:-2% 0}75%{rotate:4deg;translate:1% 0}}
@media (prefers-reduced-motion:reduce){.sp-dangling-hands *,.sp-dangling-hands:is(:hover,:focus-visible) *{animation:none!important;transition:none!important}.sp-dangling-hands:is(:hover,:focus-visible) .sp-dangling-hands-hour{rotate:var(--hour)}.sp-dangling-hands:is(:hover,:focus-visible) .sp-dangling-hands-minute{rotate:var(--minute)}}
`;

export interface DanglingHandsProps extends ComponentProps<'button'> {
  /** Width and height in pixels. */
  size?: number;
  /** Name of the button for screen readers. */
  label?: string;
  /** The time it shows, such as 10:10. */
  time?: string;
}

/** A clock whose hands shake loose when you point at it, swing down by six and wind back when you leave. */
export function DanglingHands({ size = 48, label = 'Opening hours', time = '10:10', className, style, ...props }: DanglingHandsProps) {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  // Between -180 and 180, so a hand falls the short way, the side it is already on.
  const near = (turn: number): number => ((((turn + 180) % 360) + 360) % 360) - 180;
  const hour = near((hours % 12) * 30 + minutes / 2);
  const minute = near(minutes * 6);
  // They come to rest a little apart, so both can still be seen.
  const down = (turn: number, by: number): string => `${turn < 0 ? by - 360 : by}deg`;

  return (
    <>
      <Style name="dangling-hands">{css}</Style>
      <button
        {...props}
        type="button"
        aria-label={`${label}, ${time}`}
        className={classes('sp sp-dangling-hands', className)}
        style={{ ...vars({ '--size': `${size}px`, '--hour': `${hour}deg`, '--minute': `${minute}deg`, '--hour-loose': down(hour, 202), '--minute-loose': down(minute, 174) }), ...style }}
      >
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <circle cx="24" cy="24" r="21" />
          <path className="sp-dangling-hands-mark" d="M24 7.500v2M40.500 24h-2M24 40.500v-2M7.500 24h2" />
          <path className="sp-dangling-hands-hour" d="M24 24v-9.500" />
          <path className="sp-dangling-hands-minute" d="M24 24v-15" />
          <circle cx="24" cy="24" r="2.600" fill="var(--sp-card)" strokeWidth="2" />
        </svg>
      </button>
    </>
  );
}
