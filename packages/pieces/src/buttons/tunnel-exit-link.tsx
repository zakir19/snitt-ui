import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

/** A tunnel portal seen from the front: an arch of cut stones round the dark. */
const Mouth = ({ at }: { at: number }) => (
  <svg className="sp-tunnel-exit-link-mouth" width="30" height="28" viewBox="0 0 34 32" style={{ left: at }}>
    <path d="M1 31V17C1 8 8 1 17 1S33 8 33 17V31Z" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="1.500" />
    <path d="M1 22H6M28 22H33M1.500 12L6.500 14M8 4L11 8.500M17 1V6M26 4L23 8.500M32.500 12L27.500 14" stroke="var(--sp-ink)" strokeWidth="1.200" />
    <path d="M6 31V17C6 11 11 6 17 6S28 11 28 17V31Z" style={{ fill: 'light-dark(var(--sp-ink),#000)' }} />
  </svg>
);

// lint-ok: physical - a road with two tunnel mouths, turned round as a whole for right to left
const css = `
.sp-tunnel-exit-link{display:inline-flex;align-items:center;gap:8px;min-height:48px;color:inherit;font-weight:650;text-decoration:none}
.sp-tunnel-exit-link-text{text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:5px;text-decoration-color:var(--sp-edge)}
.sp-tunnel-exit-link-road{position:relative;flex:none;display:block;width:166px;height:60px}
[dir=rtl] .sp-tunnel-exit-link-road{scale:-1 1}
.sp-tunnel-exit-link-road::after{content:'';position:absolute;left:0;right:0;bottom:3px;height:1.5px;background:var(--sp-edge)}
.sp-tunnel-exit-link-hill,.sp-tunnel-exit-link-mouth{position:absolute;bottom:4px;overflow:visible}
.sp-tunnel-exit-link-mouth{z-index:1}
.sp-tunnel-exit-link-hill{left:28px;fill:var(--sp-soft);stroke:var(--sp-edge);stroke-width:1.5;stroke-linejoin:round;transform-origin:50% 100%}
.sp-tunnel-exit-link-in,.sp-tunnel-exit-link-out{position:absolute;z-index:2;top:0;bottom:0}
.sp-tunnel-exit-link-in{left:0;width:49px;overflow:hidden}
.sp-tunnel-exit-link-out{left:117px;width:52px;clip-path:inset(-20px -20px -10px 0)}
.sp-tunnel-exit-link-car{position:absolute;left:2px;bottom:9px;overflow:visible;fill:none;stroke:var(--sp-tone);stroke-width:2.500;stroke-linecap:round;stroke-linejoin:round;transition:translate 200ms cubic-bezier(.3,0,.4,1) 130ms,rotate 120ms}
.sp-tunnel-exit-link-out .sp-tunnel-exit-link-car{translate:-32px 0;transition:translate 140ms cubic-bezier(.5,0,.8,.5),rotate 100ms}
.sp-tunnel-exit-link:is(:hover,:focus-visible) .sp-tunnel-exit-link-in .sp-tunnel-exit-link-car{translate:52px 0;transition:translate 280ms cubic-bezier(.55,0,.9,.5)}
.sp-tunnel-exit-link:is(:hover,:focus-visible) .sp-tunnel-exit-link-out .sp-tunnel-exit-link-car{translate:17px -6px;rotate:-45deg;transition:translate 340ms var(--sp-out) 460ms,rotate var(--sp-loose) 600ms}
.sp-tunnel-exit-link:is(:hover,:focus-visible) .sp-tunnel-exit-link-hill{animation:sp-tunnel-exit-link-rumble 280ms ease-in-out 240ms}
@keyframes sp-tunnel-exit-link-rumble{40%{scale:1.03 1.1}70%{scale:.99 .97}}
@media (prefers-reduced-motion:reduce){.sp-tunnel-exit-link .sp-tunnel-exit-link-road .sp-tunnel-exit-link-car{transition:none}.sp-tunnel-exit-link:is(:hover,:focus-visible) .sp-tunnel-exit-link-hill{animation:none}}
`;

export interface TunnelExitLinkProps extends ComponentProps<'a'> {
  /** The words of the link. */
  children: ReactNode;
}

/**
 * An outbound link with a tunnel after it. The arrow drives into one mouth and
 * comes out of the other, heading off the page.
 */
export function TunnelExitLink({ children, className, ...props }: TunnelExitLinkProps) {
  const car = (
    <svg className="sp-tunnel-exit-link-car" width="22" height="16" viewBox="0 0 22 16">
      <path d="M2 8H19M12 1.500L19 8L12 14.500" />
    </svg>
  );
  return (
    <>
      <Style name="tunnel-exit-link">{css}</Style>
      <a {...props} className={classes('sp sp-tunnel-exit-link', className)}>
        <span className="sp-tunnel-exit-link-text">{children}</span>
        <span className="sp-tunnel-exit-link-road" aria-hidden="true">
          <svg className="sp-tunnel-exit-link-hill" width="110" height="54" viewBox="0 0 110 54">
            <path d="M1 53C12 50 20 32 33 19L48 6Q55 1 62 6L77 19C90 32 98 50 109 53Z" />
            {/* Snow on the top, so it is a mountain and not a heap. */}
            <path d="M40 13L48 6Q55 1 62 6L70 13L63 11L57 17L50 11Z" style={{ fill: 'var(--sp-card)' }} />
          </svg>
          <Mouth at={34} />
          <Mouth at={102} />
          <span className="sp-tunnel-exit-link-in">{car}</span>
          <span className="sp-tunnel-exit-link-out">{car}</span>
        </span>
      </a>
    </>
  );
}
