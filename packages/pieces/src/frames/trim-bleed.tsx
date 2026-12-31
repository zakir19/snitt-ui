import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

// lint-ok: physical - four sides of a sheet of paper
/** When each cut starts, in the order a guillotine works: head, then side, foot and the other side. */
const CUTS = [
  ['head', 800],
  ['right', 1100],
  ['foot', 1400],
  ['left', 1700],
] as const;

const css = `
.sp-trim-bleed{--b:14px;width:min(408px,100%);margin-inline:auto;padding:34px;overflow-x:clip}
.sp-trim-bleed-box{position:relative;isolation:isolate;display:grid}
.sp-trim-bleed-print{display:grid;position:relative;animation:sp-trim-bleed-print var(--sp-loose) both}
.sp-trim-bleed-sheet{position:relative;z-index:1;display:grid;align-content:end;min-height:260px;padding:24px;background:var(--sp-tone);color:var(--sp-on-tone)}
/* Free of its bleed, the finished sheet comes up off the board. */
.sp-trim-bleed-sheet{animation:sp-trim-bleed-free var(--sp-loose) 2400ms both}
.sp-trim-bleed-target{position:absolute;z-index:2;left:calc(50% - 9px);width:18px;height:18px;border:1px solid var(--sp-ink);border-radius:50%;scale:.8;animation:sp-trim-bleed-target var(--sp-loose) 420ms both}
.sp-trim-bleed-target::before,.sp-trim-bleed-target::after{content:'';position:absolute;background:var(--sp-ink);left:-5px;right:-5px;top:8px;height:1px}
.sp-trim-bleed-target::after{left:8px;right:auto;top:-5px;bottom:-5px;width:1px;height:auto}
.sp-trim-bleed-off{position:absolute;background:var(--sp-tone);border:0 solid transparent}
.sp-trim-bleed-head{inset:calc(var(--b)*-1) calc(var(--b)*-1) auto;height:calc(var(--b) + .5px);transform-origin:100% 0}
.sp-trim-bleed-foot{inset:auto calc(var(--b)*-1) calc(var(--b)*-1);height:calc(var(--b) + .5px);transform-origin:0 100%}
.sp-trim-bleed-right{inset:0 calc(var(--b)*-1) 0 auto;width:calc(var(--b) + .5px);transform-origin:100% 100%}
.sp-trim-bleed-left{inset:0 auto 0 calc(var(--b)*-1);width:calc(var(--b) + .5px);transform-origin:0 0}
.sp-trim-bleed-head{animation:sp-trim-bleed-head 720ms var(--at) forwards}
.sp-trim-bleed-right{animation:sp-trim-bleed-right 720ms var(--at) forwards}
.sp-trim-bleed-foot{animation:sp-trim-bleed-foot 720ms var(--at) forwards}
.sp-trim-bleed-left{animation:sp-trim-bleed-left 720ms var(--at) forwards}
.sp-trim-bleed-mark{position:absolute;z-index:2;width:34px;height:34px;animation:sp-trim-bleed-mark var(--sp-loose) 260ms both}
.sp-trim-bleed-mark::before,.sp-trim-bleed-mark::after{content:'';position:absolute;background:var(--sp-ink)}
.sp-trim-bleed-mark::before{width:15px;height:1px;top:var(--y);left:calc(19px - var(--x)*.576)}
.sp-trim-bleed-mark::after{height:15px;width:1px;left:var(--x);top:calc(19px - var(--y)*.576)}
.sp-trim-bleed-rail{position:absolute;z-index:3;pointer-events:none;overflow:visible;opacity:0;animation:sp-trim-bleed-rail 460ms var(--at) linear}
.sp-trim-bleed-rail[data-side=head],.sp-trim-bleed-rail[data-side=foot]{inset-inline:-30px;height:1px}
.sp-trim-bleed-rail[data-side=left],.sp-trim-bleed-rail[data-side=right]{inset-block:-30px;width:1px}
.sp-trim-bleed-rail[data-side=head]{top:0}
.sp-trim-bleed-rail[data-side=foot]{bottom:0}
.sp-trim-bleed-rail[data-side=left]{left:0}
.sp-trim-bleed-rail[data-side=right]{right:0}
.sp-trim-bleed-run{position:absolute;inset:0;animation:sp-trim-bleed-run 300ms var(--at) cubic-bezier(.45,0,.25,1) both}
.sp-trim-bleed-run::before{content:'';position:absolute;inset:0;background:var(--sp-ink);opacity:.45}
.sp-trim-bleed-run::after{content:'';position:absolute;background:var(--sp-ink);width:66px;height:19px;border-radius:5px 0 0 5px;clip-path:polygon(0 0,80% 0,100% 100%,0 100%);background:repeating-linear-gradient(118deg,transparent 0 7px,#0006 7px 8px) right/28px 100% no-repeat,linear-gradient(90deg,var(--sp-ink) 0 58%,transparent 0),linear-gradient(#e9ecf2,#9ba1ad)}
[data-side=head] .sp-trim-bleed-run{--from:-100% 0}
[data-side=head] .sp-trim-bleed-run::after{right:-12px;bottom:0}
[data-side=right] .sp-trim-bleed-run{--from:0 -100%}
[data-side=right] .sp-trim-bleed-run::after{left:-23px;bottom:11px;rotate:90deg}
[data-side=foot] .sp-trim-bleed-run{--from:100% 0}
[data-side=foot] .sp-trim-bleed-run::after{left:-12px;top:0;rotate:180deg}
[data-side=left] .sp-trim-bleed-run{--from:0 100%}
[data-side=left] .sp-trim-bleed-run::after{right:-23px;top:11px;rotate:-90deg}
@keyframes sp-trim-bleed-free{from{translate:0 0;box-shadow:0 0 0 0 #0000}to{translate:0 -5px;box-shadow:0 18px 26px -14px #0008}}
@keyframes sp-trim-bleed-target{from{opacity:0;rotate:-180deg}}
@keyframes sp-trim-bleed-print{from{scale:.72;opacity:0}30%{opacity:1}}
@keyframes sp-trim-bleed-mark{from{opacity:0;translate:var(--dx) var(--dy)}}
@keyframes sp-trim-bleed-rail{0%,88%{opacity:1}100%{opacity:0}}
@keyframes sp-trim-bleed-run{from{translate:var(--from)}}
/* A strip sags from the end the blade has freed, then lets go. */
@keyframes sp-trim-bleed-head{38%{rotate:-5deg;translate:0 -4px;animation-timing-function:cubic-bezier(.5,0,.9,.5)}78%{opacity:1}100%{rotate:-19deg;translate:-14px 74px;opacity:0}}
@keyframes sp-trim-bleed-right{38%{rotate:5deg;translate:4px 0;animation-timing-function:cubic-bezier(.5,0,.9,.5)}78%{opacity:1}100%{rotate:24deg;translate:18px 90px;opacity:0}}
@keyframes sp-trim-bleed-foot{38%{rotate:-5deg;translate:0 4px;animation-timing-function:cubic-bezier(.5,0,.9,.5)}78%{opacity:1}100%{rotate:-14deg;translate:8px 96px;opacity:0}}
@keyframes sp-trim-bleed-left{38%{rotate:5deg;translate:-4px 0;animation-timing-function:cubic-bezier(.5,0,.9,.5)}78%{opacity:1}100%{rotate:-22deg;translate:-18px 90px;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-trim-bleed-print,.sp-trim-bleed-mark,.sp-trim-bleed-sheet,.sp-trim-bleed-target{animation:none}.sp-trim-bleed-off,.sp-trim-bleed-rail{display:none}}
@media (forced-colors:active){.sp-trim-bleed-sheet{border:1px solid}.sp-trim-bleed-off,.sp-trim-bleed-rail{display:none}}
`;

export interface TrimBleedProps extends ComponentProps<'div'> {
  /** What is printed on the sheet. It sits on the accent colour. */
  children: ReactNode;
}

/** Two hairlines per corner, standing clear of the sheet, on the lines the blade follows. */
const CORNERS = [
  { top: -34, left: -34, x: 33, y: 33, dx: -14, dy: -14 },
  { top: -34, right: -34, x: 0, y: 33, dx: 14, dy: -14 },
  { bottom: -34, right: -34, x: 0, y: 0, dx: 14, dy: 14 },
  { bottom: -34, left: -34, x: 33, y: 0, dx: -14, dy: 14 },
];

/** A printed sheet that is trimmed in front of you: colour runs over the edge, crop marks settle, a blade follows them and the offcuts drop. */
export function TrimBleed({ children, className, ...props }: TrimBleedProps) {
  return (
    <>
      <Style name="trim-bleed">{css}</Style>
      <div {...props} className={classes('sp sp-trim-bleed', className)}>
        <div className="sp-trim-bleed-box">
          <div className="sp-trim-bleed-print">
            {CUTS.map(([side, at]) => (
              <span key={side} className={`sp-trim-bleed-off sp-trim-bleed-${side}`} style={vars({ '--at': `${at + 260}ms` })} aria-hidden="true" />
            ))}
            <div className="sp-trim-bleed-sheet">{children}</div>
          </div>
          <span className="sp-trim-bleed-target" aria-hidden="true" style={{ top: -30 }} />
          <span className="sp-trim-bleed-target" aria-hidden="true" style={{ bottom: -30 }} />
          {CORNERS.map(({ x, y, dx, dy, ...place }) => (
            <span key={`${dx} ${dy}`} className="sp-trim-bleed-mark" aria-hidden="true" style={{ ...place, ...vars({ '--x': `${x}px`, '--y': `${y}px`, '--dx': `${dx}px`, '--dy': `${dy}px` }) }} />
          ))}
          {CUTS.map(([side, at]) => (
            <span key={side} className="sp-trim-bleed-rail" data-side={side} style={vars({ '--at': `${at}ms` })} aria-hidden="true">
              <span className="sp-trim-bleed-run" style={vars({ '--at': `${at}ms` })} />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}
