import type { ComponentProps, ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

/** How long the needle takes all the way round, a quarter of it per side. */
const ROUND = 2400;

/**
 * The four sides. `n` is how many stitches fit, `start` the moment (0 to 1) the
 * needle is at the left or top end, `way` whether it then travels right or down
 * (1) or left or up (-1). It sets off from the middle of the lower side.
 */
const SIDES = [
  { side: 'bottom', n: 6, start: 0.125, way: -1 },
  { side: 'left', n: 4, start: 0.375, way: -1 },
  { side: 'top', n: 6, start: 0.375, way: 1 },
  { side: 'right', n: 4, start: 0.625, way: 1 },
] as const;

// lint-ok: physical - the lace runs round all four sides, the same in every language
const css = `
.sp-threaded-ribbon{--ribbon:var(--sp-tone);--w:14px;--in:22px;position:relative;width:min(100%,340px);margin-block-end:30px;padding:52px 46px 58px;border-radius:12px;background:var(--sp-card);box-shadow:0 1px 2px #0000001f,0 18px 34px -24px #0009;text-align:center;animation:sp-threaded-ribbon-cinch var(--sp-loose) ${ROUND}ms}
.sp-threaded-ribbon-lace{position:absolute;inset:var(--in);container-type:size;pointer-events:none}
.sp-threaded-ribbon-side{position:absolute}
.sp-threaded-ribbon-side[data-side=top],.sp-threaded-ribbon-side[data-side=bottom]{left:0;right:0;height:0;top:0}
.sp-threaded-ribbon-side[data-side=bottom]{top:100%}
.sp-threaded-ribbon-side[data-side=left],.sp-threaded-ribbon-side[data-side=right]{top:0;bottom:0;width:0;left:0}
.sp-threaded-ribbon-side[data-side=right]{left:100%}
.sp-threaded-ribbon-run,.sp-threaded-ribbon-slit{position:absolute}
.sp-threaded-ribbon-run{background:var(--ribbon);animation:sp-threaded-ribbon-lay var(--t) var(--d) linear both}
.sp-threaded-ribbon-run::after{content:'';position:absolute;border:solid color-mix(in oklab,var(--sp-on-tone),transparent 55%)}
:is([data-side=top],[data-side=bottom])>.sp-threaded-ribbon-run{top:calc(var(--w)/-2);height:var(--w);left:var(--a);width:var(--len)}
:is([data-side=left],[data-side=right])>.sp-threaded-ribbon-run{left:calc(var(--w)/-2);width:var(--w);top:var(--a);height:var(--len)}
:is([data-side=top],[data-side=bottom])>.sp-threaded-ribbon-run::after{inset:3px 0;border-width:1px 0}
:is([data-side=left],[data-side=right])>.sp-threaded-ribbon-run::after{inset:0 3px;border-width:0 1px}
/* Under the card the ribbon only shows through as a shade. */
.sp-threaded-ribbon-side::before{content:'';position:absolute;background:var(--ribbon);opacity:.13;animation:sp-threaded-ribbon-come 600ms ${ROUND * 0.7}ms both}
:is([data-side=top],[data-side=bottom])::before{left:0;right:0;top:-5px;height:10px}
:is([data-side=left],[data-side=right])::before{top:0;bottom:0;left:-5px;width:10px}
.sp-threaded-ribbon-slit{border-radius:2px;background:var(--sp-edge)}
:is([data-side=top],[data-side=bottom])>.sp-threaded-ribbon-slit{top:-10px;height:20px;width:2px;left:var(--a);translate:-50% 0}
:is([data-side=left],[data-side=right])>.sp-threaded-ribbon-slit{left:-10px;width:20px;height:2px;top:var(--a);translate:0 -50%}
/* Where the ribbon turns a corner it folds over itself. */
.sp-threaded-ribbon-fold{position:absolute;width:var(--w);height:var(--w);translate:-50% -50%;background:linear-gradient(var(--angle),#0000 50%,#0004 50%),var(--ribbon);animation:sp-threaded-ribbon-come 80ms var(--d) both}
.sp-threaded-ribbon-bodkin{position:absolute;left:0;top:0;width:41px;height:12px;margin:-6px 0 0 -12px;transform-origin:12px 50%;overflow:visible;animation:sp-threaded-ribbon-sew ${ROUND}ms linear both}
.sp-threaded-ribbon-bow{position:absolute;left:calc(50% - 60px);bottom:-38px;width:120px;height:78px;overflow:visible;pointer-events:none;filter:drop-shadow(0 2px 2px #0004)}
.sp-threaded-ribbon-loop{fill:none;stroke:var(--ribbon);stroke-width:10;stroke-linejoin:round;transform-origin:60px 18px;animation:sp-threaded-ribbon-loop var(--sp-loose) ${ROUND}ms both}
.sp-threaded-ribbon-tail{fill:var(--ribbon);transform-origin:60px 18px;animation:sp-threaded-ribbon-tail 900ms calc(${ROUND}ms + var(--i)*70ms) var(--sp-out) both}
.sp-threaded-ribbon-knot{fill:var(--ribbon);stroke:var(--sp-card);stroke-width:1.5;transform-origin:60px 18px;animation:sp-threaded-ribbon-loop var(--sp-pop) ${ROUND - 60}ms both}
.sp-threaded-ribbon-shade{fill:none;stroke:#0004;stroke-width:1.5;animation:sp-threaded-ribbon-come 200ms ${ROUND}ms both}
@keyframes sp-threaded-ribbon-lay{from{clip-path:var(--from)}to{clip-path:inset(0)}}
@keyframes sp-threaded-ribbon-come{from{opacity:0}}
@keyframes sp-threaded-ribbon-sew{
0%{translate:50cqw 100cqh;rotate:180deg}12.4%{rotate:180deg}12.5%{translate:0 100cqh}12.6%{rotate:270deg}
37.4%{rotate:270deg}37.5%{translate:0 0}37.6%{rotate:360deg}62.4%{rotate:360deg}62.5%{translate:100cqw 0}62.6%{rotate:450deg}
87.4%{rotate:450deg}87.5%{translate:100cqw 100cqh}87.6%{rotate:540deg}96%{opacity:1}100%{translate:50cqw 100cqh;rotate:540deg;opacity:0}}
/* Pulled tight: the card gives for a moment. */
@keyframes sp-threaded-ribbon-cinch{35%{scale:.965 .975}}
@keyframes sp-threaded-ribbon-loop{from{scale:0;opacity:0}20%{opacity:1}}
@keyframes sp-threaded-ribbon-tail{from{scale:0;rotate:var(--swing)}35%{rotate:calc(var(--swing)*-.7)}65%{rotate:calc(var(--swing)*.3)}}
@media (prefers-reduced-motion:reduce){.sp-threaded-ribbon,.sp-threaded-ribbon *,.sp-threaded-ribbon ::before{animation:none!important}.sp-threaded-ribbon-bodkin{display:none}}
@media (forced-colors:active){.sp-threaded-ribbon{border:1px solid}.sp-threaded-ribbon-run,.sp-threaded-ribbon-fold{background:CanvasText}.sp-threaded-ribbon-loop{stroke:CanvasText}.sp-threaded-ribbon-tail,.sp-threaded-ribbon-knot{fill:CanvasText}}
`;

/** The visible stretches and the slits of one side. Half of each stitch dips under the card. */
function stitches({ n, start, way }: (typeof SIDES)[number]): ReactNode[] {
  const half = 0.31 / n;
  return Array.from({ length: n + 1 }, (_, k) => {
    const from = Math.max(0, k / n - half);
    const to = Math.min(1, k / n + half);
    // The end the needle reaches first, as a moment on its way round.
    const moment = (((start + way * 0.25 * (way === 1 ? from : to)) % 1) + 1) % 1;
    const knotted = start === 0.125 && k === n / 2;
    const delay = knotted ? 0 : moment * ROUND;
    // It grows the way the needle goes: n is 4 on the upright sides.
    const clip = n === 4 ? (way === 1 ? '0 0 100% 0' : '100% 0 0 0') : way === 1 ? '0 100% 0 0' : '0 0 0 100%';
    return [
      <span
        key={`run ${k}`}
        className="sp-threaded-ribbon-run"
        style={vars({
          '--a': `${(from * 100).toFixed(2)}%`,
          '--len': `${((to - from) * 100).toFixed(2)}%`,
          '--d': `${delay.toFixed(0)}ms`,
          '--t': `${((to - from) * 0.25 * ROUND).toFixed(0)}ms`,
          '--from': `inset(${clip})`,
        })}
      />,
      k > 0 && <span key={`in ${k}`} className="sp-threaded-ribbon-slit" style={vars({ '--a': `${(from * 100).toFixed(2)}%` })} />,
      k < n && <span key={`out ${k}`} className="sp-threaded-ribbon-slit" style={vars({ '--a': `${(to * 100).toFixed(2)}%` })} />,
    ];
  });
}

export interface ThreadedRibbonProps extends ComponentProps<'div'> {
  /** What the ribbon frames. */
  children: ReactNode;
  /** The colour of the ribbon. */
  ribbon?: string;
}

/** A card with slits round its edge. A needle threads a ribbon through them, all the way round, and it ties itself into a bow. */
export function ThreadedRibbon({ children, ribbon, className, style, ...props }: ThreadedRibbonProps) {
  return (
    <>
      <Style name="threaded-ribbon">{css}</Style>
      <div {...props} className={classes('sp sp-threaded-ribbon', className)} style={{ ...(ribbon ? vars({ '--ribbon': ribbon }) : {}), ...style }}>
        {children}
        <span className="sp-threaded-ribbon-lace" aria-hidden="true">
          {SIDES.map((side) => (
            <span key={side.side} className="sp-threaded-ribbon-side" data-side={side.side}>
              {stitches(side)}
            </span>
          ))}
          {/* Top left, top right, bottom right, bottom left, as the needle passes them. */}
          {[
            ['0', '0', '315deg', 0.375],
            ['100%', '0', '45deg', 0.625],
            ['100%', '100%', '135deg', 0.875],
            ['0', '100%', '225deg', 0.125],
          ].map(([left, top, angle, moment]) => (
            <span key={angle} className="sp-threaded-ribbon-fold" style={{ left, top, ...vars({ '--angle': String(angle), '--d': `${Number(moment) * ROUND}ms` }) }} />
          ))}
          {/* A blunt needle with a long eye: it leads the ribbon. */}
          <svg className="sp-threaded-ribbon-bodkin" viewBox="0 0 34 10">
            <path d="M0 2.5C12 .5 26 1 34 5C26 9 12 9.5 0 7.5Z" fill="var(--sp-ink)" />
            <rect x="4" y="3.8" width="10" height="2.4" rx="1.2" fill="var(--sp-card)" />
          </svg>
        </span>
        <svg className="sp-threaded-ribbon-bow" viewBox="0 0 120 78" aria-hidden="true">
          <path className="sp-threaded-ribbon-tail" style={vars({ '--i': 0, '--swing': '-34deg' })} d="M55 20L28 66L40 63L44 74L65 23Z" />
          <path className="sp-threaded-ribbon-tail" style={vars({ '--i': 1, '--swing': '34deg' })} d="M65 20L92 66L80 63L76 74L55 23Z" />
          <path className="sp-threaded-ribbon-loop" d="M60 18C46 -2 16 0 17 17C18 33 44 29 60 18ZM60 18C74 -2 104 0 103 17C102 33 76 29 60 18Z" />
          <rect className="sp-threaded-ribbon-knot" x="51" y="9" width="18" height="19" rx="6" />
          <path className="sp-threaded-ribbon-shade" d="M55 12.5Q60 17 65 12.5M55 24.5Q60 20 65 24.5" />
        </svg>
      </div>
    </>
  );
}
