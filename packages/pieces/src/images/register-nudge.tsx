import { useId, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const PLATES = [
  { ink: '#00ffff', x: -11, y: 7 },
  { ink: '#ff00ff', x: 11, y: -6 },
  { ink: '#ffff00', x: 6, y: 11 },
] as const;

/** Keeps one channel of the picture and turns the other two white, so the three plates multiplied give the picture back. */
const only = (channel: number): string =>
  [0, 1, 2, 3].flatMap((row) => [0, 1, 2, 3, 4].map((column) => Number(row < 3 && row !== channel ? column === 4 : row === column))).join(' ');

const css = `
.sp-register-nudge{position:relative;isolation:isolate;width:min(100%,340px);aspect-ratio:4/5;margin:0;overflow:clip;border-radius:6px;background:#fff;box-shadow:0 1px 3px rgb(0 0 0/.25)}
.sp-register-nudge-plate{position:absolute;inset:0;mix-blend-mode:multiply;animation:sp-register-nudge-home 2400ms 1900ms steps(1) both}
.sp-register-nudge-print{position:absolute;inset:36px;animation:sp-register-nudge-roll 460ms calc(var(--i)*520ms) var(--sp-both) both}
.sp-register-nudge-print>*{width:100%;height:100%}
.sp-register-nudge-cross{position:absolute;width:20px;height:20px;margin:12px;animation:sp-register-nudge-mark 1ms calc(var(--i)*520ms) both}
.sp-register-nudge-cross:nth-of-type(1){left:0;top:0}
.sp-register-nudge-cross:nth-of-type(2){right:0;top:0} /* lint-ok: physical - registration marks sit on the four corners of the sheet */
.sp-register-nudge-cross:nth-of-type(3){left:0;bottom:0}
.sp-register-nudge-cross:nth-of-type(4){right:0;bottom:0}
.sp-register-nudge-bar{position:absolute;bottom:11px;left:50%;display:flex;translate:-50% 0}
.sp-register-nudge-bar i{width:16px;height:12px;animation:sp-register-nudge-mark 1ms calc(var(--i)*520ms) both}
@keyframes sp-register-nudge-roll{from{clip-path:inset(100% 0 0 0)}to{clip-path:inset(0)}}
@keyframes sp-register-nudge-mark{from{opacity:0}}
@keyframes sp-register-nudge-home{0%{translate:var(--x) var(--y)}18%{translate:calc(var(--x)*.6) calc(var(--y)*.6)}36%{translate:calc(var(--x)*.33) calc(var(--y)*.33)}54%{translate:calc(var(--x)*.15) calc(var(--y)*.15)}72%{translate:calc(var(--x)*.05) calc(var(--y)*.05)}90%,100%{translate:0 0}}
@media (prefers-reduced-motion:reduce){.sp-register-nudge-plate,.sp-register-nudge-print,.sp-register-nudge-cross,.sp-register-nudge-bar i{animation:none}}
@media (forced-colors:active){.sp-register-nudge{forced-color-adjust:none}}
`;

export interface RegisterNudgeProps extends ComponentProps<'figure'> {
  /** The picture to print. It should fill a box four wide and five high. */
  children: ReactNode;
  /** What the picture shows, for screen readers. */
  label: string;
}

/** A picture that arrives as a colour print: one ink plate at a time, each a little off, then nudged until the crosses meet. */
export function RegisterNudge({ children, label, className, ...props }: RegisterNudgeProps) {
  const id = useId().replaceAll(':', '');
  return (
    <>
      <Style name="register-nudge">{css}</Style>
      <figure role="img" aria-label={label} {...props} className={classes('sp sp-register-nudge', className)} dir="ltr">
        {PLATES.map((plate, index) => (
          <div key={plate.ink} className="sp-register-nudge-plate" style={vars({ '--x': `${plate.x}px`, '--y': `${plate.y}px`, '--i': index })} aria-hidden="true" inert>
            <div className="sp-register-nudge-print" style={{ filter: `url(#${id}-${index})` }}>
              {children}
            </div>
            {[0, 1, 2, 3].map((corner) => (
              <svg key={corner} className="sp-register-nudge-cross" viewBox="0 0 22 22">
                <path fill="none" stroke={plate.ink} strokeWidth="1.5" d="M11 0v22M0 11h22M5 11a6 6 0 1 0 12 0 6 6 0 1 0-12 0" />
              </svg>
            ))}
            <span className="sp-register-nudge-bar">
              {PLATES.map((other, at) => (
                <i key={other.ink} style={{ background: at === index ? plate.ink : undefined }} />
              ))}
            </span>
          </div>
        ))}
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
          {PLATES.map((plate, channel) => (
            <filter key={plate.ink} id={`${id}-${channel}`} colorInterpolationFilters="sRGB">
              <feColorMatrix values={only(channel)} />
            </filter>
          ))}
        </svg>
      </figure>
    </>
  );
}
