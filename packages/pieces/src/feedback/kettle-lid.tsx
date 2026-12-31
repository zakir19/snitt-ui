import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const css = `
.sp-kettle-lid{display:grid;justify-items:center;width:min(100%,320px);text-align:center}
.sp-kettle-lid-stove{position:relative;width:100%}
.sp-kettle-lid svg{width:100%;overflow:visible}
.sp-kettle-lid-up{transition:translate var(--sp-loose),rotate var(--sp-loose)}
.sp-kettle-lid-rattle{animation:sp-kettle-lid-rattle .26s linear infinite;animation-play-state:paused;transform-origin:150px 108px}
.sp-kettle-lid[data-rattling] .sp-kettle-lid-rattle{animation-play-state:running}
.sp-kettle-lid[data-done] .sp-kettle-lid-rattle{animation:none}
.sp-kettle-lid[data-done] .sp-kettle-lid-up{translate:-90px -30px;rotate:-24deg}
.sp-kettle-lid-flame{transform-box:fill-box;transform-origin:50% 100%;transition:scale 250ms,opacity 250ms;animation:sp-kettle-lid-flicker .5s ease-in-out infinite alternate}
.sp-kettle-lid-wisp{fill:none;stroke:var(--sp-edge);stroke-width:4;stroke-linecap:round;stroke-dasharray:14 22;animation:sp-kettle-lid-wisp .9s linear infinite;transition:opacity 300ms}
.sp-kettle-lid-cloud{fill:color-mix(in oklab,var(--sp-ink) 9%,var(--sp-card));opacity:0;scale:.2;translate:0 40px;transform-origin:150px 100px;transition:opacity 150ms,scale 200ms,translate 200ms}
.sp-kettle-lid[data-done] .sp-kettle-lid-cloud{opacity:1;scale:1;translate:0 0;transition:opacity 200ms var(--wait),scale var(--sp-loose) var(--wait),translate var(--sp-loose) var(--wait)}
.sp-kettle-lid-cloud-edge{stroke:var(--sp-edge);stroke-width:4}
.sp-kettle-lid-result{position:absolute;inset-inline:16px;top:11%;display:flex;justify-content:center;opacity:0;translate:0 74px;scale:.5;visibility:hidden}
.sp-kettle-lid[data-done] .sp-kettle-lid-cloud-edge{stroke:var(--sp-edge);stroke-width:4}
.sp-kettle-lid-result{opacity:1;translate:0 0;scale:1;visibility:visible;transition:opacity 200ms .2s,translate var(--sp-loose) .2s,scale var(--sp-loose) .2s}
.sp-kettle-lid-result>span{padding:9px 16px;border-radius:999px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:15px;line-height:1.3}
.sp-kettle-lid-status{margin-top:10px;font-size:15px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
@keyframes sp-kettle-lid-rattle{0%,100%{translate:0 0;rotate:0deg}20%{translate:0 calc(var(--amp) * -9px);rotate:calc(var(--amp) * -7deg)}40%{translate:0 0;rotate:calc(var(--amp) * 2deg)}65%{translate:0 calc(var(--amp) * -6px);rotate:calc(var(--amp) * 6deg)}85%{translate:0 0;rotate:calc(var(--amp) * -1deg)}}
@keyframes sp-kettle-lid-flicker{to{transform:scaleY(.8)}}
@keyframes sp-kettle-lid-wisp{to{stroke-dashoffset:-36}}
@media (prefers-reduced-motion:reduce){.sp-kettle-lid-rattle,.sp-kettle-lid-flame,.sp-kettle-lid-wisp{animation:none!important}.sp-kettle-lid-up,.sp-kettle-lid-flame,.sp-kettle-lid-cloud,.sp-kettle-lid[data-done] .sp-kettle-lid-cloud{transition:none}.sp-kettle-lid[data-done] .sp-kettle-lid-cloud-edge{stroke:var(--sp-edge);stroke-width:4}
.sp-kettle-lid-result{transition:opacity 200ms}}
@media (forced-colors:active){.sp-kettle-lid-result>span{border:1px solid CanvasText}.sp-kettle-lid svg [stroke]{stroke:CanvasText}}
`;

// A narrow neck out of the mouth that billows above the handle, so the kettle stays in sight.
const CLOUD = [
  [150, 92, 15],
  [146, 70, 19],
  [106, 48, 22],
  [196, 46, 24],
  [130, 32, 28],
  [172, 28, 30],
  [152, 56, 30],
] as const;

export interface KettleLidProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** How far the job has come, from 0 to 1. */
  progress: number;
  /** What the job is called while it runs. */
  label: string;
  /** The line the steam carries up when it is done. */
  children: ReactNode;
}

/** A long job warms a kettle. The lid starts to chatter as the end comes near, and lifts on a puff of steam that carries the result up. */
export function KettleLid({ progress, label, children, className, ...props }: KettleLidProps) {
  const p = Math.min(1, Math.max(0, progress));
  const done = p >= 1;
  // Nothing moves until the water is nearly there.
  const amp = Math.max(0, (p - 0.45) / 0.55) ** 1.2;

  return (
    <>
      <Style name="kettle-lid">{css}</Style>
      <div {...props} className={classes('sp sp-kettle-lid', className)} data-rattling={amp > 0 && !done ? '' : undefined} data-done={done || undefined} style={{ ...vars({ '--amp': amp.toFixed(2) }), ...props.style }}>
        <div className="sp-kettle-lid-stove">
          <svg viewBox="0 0 300 250" aria-hidden="true">
            {[0, 1].map((i) => (
              <path key={i} className="sp-kettle-lid-wisp" d={i ? 'M258 112q14 -10 4 -24t6 -28' : 'M250 108q-12 -14 0 -26t-4 -28'} style={{ opacity: done ? 0 : Math.max(0, p - 0.35) * 1.5 * (i ? 0.7 : 1) }} />
            ))}
            <path d="M94 108C78 30 222 30 206 108" fill="none" stroke="var(--sp-ink)" strokeWidth="9" strokeLinecap="round" />
            {/* Spout, belly and rim of the kettle. */}
            <path d="M212 160C236 156 232 120 256 112L264 122C246 136 250 180 222 192Z" fill="var(--sp-tone)" stroke="var(--sp-ink)" strokeWidth="3" strokeLinejoin="round" />
            <path d="M96 108H204C230 130 236 176 226 204Q222 214 208 214H92Q78 214 74 204C64 176 70 130 96 108Z" fill="var(--sp-tone)" stroke="var(--sp-ink)" strokeWidth="3" />
            <path d="M90 128C80 146 78 170 84 192" fill="none" stroke="var(--sp-on-tone)" strokeWidth="6" strokeLinecap="round" opacity=".55" />
            <rect x="94" y="104" width="112" height="9" rx="4.5" fill="var(--sp-ink)" />
            {/* Outlines first and the fills on top, so that only the edge of the whole puff is drawn. */}
            {['edge', 'fill'].map((layer) =>
              CLOUD.map(([x, y, r], i) => <circle key={`${layer}${i}`} className={`sp-kettle-lid-cloud sp-kettle-lid-cloud-${layer}`} cx={x} cy={y} r={r} style={vars({ '--wait': `${i * 35}ms` })} />),
            )}
            <g className="sp-kettle-lid-up">
              <g className="sp-kettle-lid-rattle">
                <path d="M100 104Q108 84 150 84T200 104Z" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="3" strokeLinejoin="round" />
                <circle cx="150" cy="76" r="9" fill="var(--sp-ink)" />
              </g>
            </g>
            <path d="M60 232H240M86 232l6 -16M214 232l-6 -16" stroke="var(--sp-ink)" strokeWidth="6" strokeLinecap="round" />
            {[112, 138, 162, 188].map((x, i) => (
              <path key={x} className="sp-kettle-lid-flame" d={`M${x} 231q-10 -6 -5 -15q1 5 4 5q-2 -10 5 -15q0 9 5 14q4 7 -9 11z`} fill="var(--sp-8)" style={{ animationDelay: `${i * -0.13}s`, scale: String(done ? 0.3 : 0.85 + p * 0.65), opacity: done ? 0 : 1 }} />
            ))}
          </svg>
          <div className="sp-kettle-lid-result" role="status">
            {done && <span>{children}</span>}
          </div>
        </div>
        <p className="sp-kettle-lid-status" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p * 100)}>
          {done ? `${label}: done` : `${label}: ${Math.round(p * 100)}%`}
        </p>
      </div>
    </>
  );
}
