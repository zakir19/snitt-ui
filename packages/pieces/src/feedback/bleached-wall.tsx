import { useId, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-bleached-wall{width:min(100%,360px);border-radius:16px;background:var(--sp-card);overflow:clip;text-align:center}
.sp-bleached-wall-paper{--faded:color-mix(in oklab,var(--sp-tone) 7%,var(--sp-card));--fresh:color-mix(in oklab,var(--sp-tone) 30%,var(--sp-card));position:relative;height:216px;display:grid;place-items:center;border-block-end:6px solid var(--sp-soft)}
.sp-bleached-wall-paper>svg{position:absolute;inset:0;width:100%;height:100%}
.sp-bleached-wall-hung{position:relative;width:184px;height:128px;margin-block-start:22px}
.sp-bleached-wall-hung svg{position:absolute;overflow:visible}
.sp-bleached-wall-picture{inset:-4px;width:calc(100% + 8px);height:calc(100% + 8px);z-index:1;transform-origin:50% 0;opacity:0;animation:sp-bleached-wall-take 1s .45s both}
.sp-bleached-wall-nail{inset-inline-start:calc(50% - 12px);top:-27px;width:24px;height:42px;z-index:2}
.sp-bleached-wall-swing{transform-origin:12px 6px;rotate:7deg;animation:sp-bleached-wall-swing 2.4s .95s both;transition:rotate var(--sp-loose)}
.sp-bleached-wall:is(:hover,:focus-within) .sp-bleached-wall-swing{animation:none;rotate:-16deg}
.sp-bleached-wall-words{display:grid;justify-items:center;gap:6px;padding:18px 20px 20px}
.sp-bleached-wall h2{font-size:20px;font-weight:700;line-height:1.3}
.sp-bleached-wall p{color:var(--sp-quiet);font-size:15px;line-height:1.45}
.sp-bleached-wall-words a{display:inline-flex;align-items:center;min-height:44px;margin-block-start:6px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;text-decoration:none;transition:scale var(--sp-press)}
.sp-bleached-wall-words a:active{scale:.95}
@keyframes sp-bleached-wall-take{0%{opacity:1;translate:0 0;rotate:0deg;scale:1;animation-timing-function:ease-in-out}22%{opacity:1;translate:0 -9px;rotate:-2.5deg;scale:1.02}48%{opacity:1;translate:6px -16px;rotate:3deg;scale:1.06;animation-timing-function:cubic-bezier(.6,0,1,1)}100%{opacity:0;translate:70px -40px;rotate:11deg;scale:1.1}}
@keyframes sp-bleached-wall-swing{0%{rotate:0deg}9%{rotate:42deg}22%{rotate:-30deg}36%{rotate:23deg}50%{rotate:-11deg}63%{rotate:16deg}76%{rotate:0deg}88%{rotate:10deg}100%{rotate:7deg}}
@media (prefers-reduced-motion:reduce){.sp-bleached-wall-picture,.sp-bleached-wall-swing{animation:none}.sp-bleached-wall-swing,.sp-bleached-wall-words a{transition:none}}
@media (forced-colors:active){.sp-bleached-wall-patch{stroke:CanvasText}}
`;

/** Wallpaper: stripes with a small sprig between them, in ink as strong as the light has left it. */
function Paper({ id, ground, strength }: { id: string; ground: string; strength: number }) {
  return (
    <>
      <pattern id={id} width="36" height="40" patternUnits="userSpaceOnUse">
        <rect width="36" height="40" fill={ground} />
        <g fill="var(--sp-tone)" opacity={strength}>
          <rect x="0" width="7" height="40" />
          <rect x="10" width="1.5" height="40" />
          <path d="M23 8q6 3 0 10q-6 -7 0 -10zM23 20q7 -4 8 2q-5 3 -8 -2zM23 20q-7 -4 -8 2q5 3 8 -2z" />
          <rect x="22.4" y="17" width="1.2" height="12" />
          <circle cx="23" cy="35" r="1.8" />
        </g>
      </pattern>
    </>
  );
}

export interface BleachedWallProps extends Omit<ComponentProps<'section'>, 'title'> {
  /** What happened to the page. */
  heading: string;
  /** One sentence on what to do now. */
  children: ReactNode;
  /** Text of the link back. */
  action: string;
  /** Where the link goes. */
  href: string;
}

/** A deleted page shows the unfaded rectangle where a picture used to hang, its bare nail still swinging and the dust line under it. */
export function BleachedWall({ heading, children, action, href, className, ...props }: BleachedWallProps) {
  const id = useId();
  return (
    <>
      <Style name="bleached-wall">{css}</Style>
      <section {...props} className={classes('sp sp-bleached-wall', className)}>
        <div className="sp-bleached-wall-paper" aria-hidden="true">
          {/* Both papers hang from the same middle, so the pattern runs straight on across the edge of the patch. */}
          <svg>
            <Paper id={`${id}a`} ground="var(--faded)" strength={0.09} />
            <Paper id={`${id}b`} ground="var(--fresh)" strength={0.3} />
            <svg x="50%" y="50%" overflow="visible">
              <rect x="-480" y="-108" width="960" height="216" fill={`url(#${id}a)`} />
              <rect className="sp-bleached-wall-patch" x="-92" y="-53" width="184" height="128" fill={`url(#${id}b)`} stroke="var(--sp-tone)" strokeOpacity=".4" />
            </svg>
          </svg>
          <div className="sp-bleached-wall-hung">
            {/* Dust settled on the top of the frame and along the wall below it. */}
            <svg style={{ insetInline: 0, bottom: -12, width: '100%', height: 12 }} viewBox="0 0 184 12" preserveAspectRatio="none">
              <path d="M1 2Q48 5 96 3t87 -1q-30 6 -88 6T1 2z" fill="var(--sp-ink)" opacity=".3" />
              <path d="M14 8h3M40 10h2M71 9h4M118 10h2M150 8h3M171 9h2" stroke="var(--sp-ink)" strokeWidth="1.5" strokeLinecap="round" opacity=".35" />
            </svg>
            <svg className="sp-bleached-wall-picture" viewBox="0 0 192 136" preserveAspectRatio="none">
              <rect x="1" y="1" width="190" height="134" rx="3" fill="var(--sp-ink)" />
              <rect x="9" y="9" width="174" height="118" fill="var(--sp-card)" />
              <path d="M22 108L68 52l24 28 18 -20 58 48z" fill="var(--sp-tone)" />
              <path d="M57 66l11 -14 11 13 -7 -2 -5 6 -4 -5z" fill="var(--sp-card)" />
              <circle cx="146" cy="40" r="12" fill="var(--sp-2)" />
              <path d="M22 108h146" stroke="var(--sp-ink)" strokeWidth="2.5" />
            </svg>
            <svg className="sp-bleached-wall-nail" viewBox="0 0 24 42">
              <g className="sp-bleached-wall-swing">
                <path d="M10 6h4l-.6 26L12 36l-1.4 -4z" fill="var(--sp-ink)" />
                <rect x="6" y="30" width="12" height="5" rx="2.5" fill="var(--sp-ink)" />
              </g>
              <circle cx="12" cy="6" r="4" fill="var(--sp-edge)" stroke="var(--sp-ink)" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
        <div className="sp-bleached-wall-words">
          <h2>{heading}</h2>
          <p>{children}</p>
          <a href={href}>{action}</a>
        </div>
      </section>
    </>
  );
}
