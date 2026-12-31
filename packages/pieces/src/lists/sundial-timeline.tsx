import type { ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

/* The edge of the shade lies this far down the window. Every row measures itself against that one line. */
const LINE = 'view(block 45% 55%)';

const css = `
.sp-sundial-timeline{--sun:light-dark(color-mix(in oklab,var(--sp-2) 22%,var(--sp-card)),color-mix(in oklab,var(--sp-2) 32%,var(--sp-card)));--shade:light-dark(color-mix(in oklab,var(--sp-ink) 11%,var(--sp-card)),color-mix(in oklab,#000 42%,var(--sp-card)));--way:1;--stone:light-dark(var(--sp-card),color-mix(in oklab,var(--sp-ink) 72%,var(--sp-card)));--umbra:light-dark(var(--sp-ink),#000);border-radius:16px;overflow:clip;background:var(--sun)}
[dir=rtl] .sp-sundial-timeline{--way:-1}
.sp-sundial-timeline-row{position:relative;isolation:isolate;display:grid;grid-template-columns:80px 1fr;gap:8px;padding:14px 18px 26px 0}
.sp-sundial-timeline-shade{position:absolute;inset:0;z-index:-1;background:var(--shade);clip-path:inset(0 0 100% 0);display:none}
.sp-sundial-timeline-dial{position:relative;height:30px}
/* The face of the dial, with its hour marks round the rim. */
.sp-sundial-timeline-face{position:absolute;inset-inline-start:27px;top:-12px;width:54px;height:54px;border-radius:50%;border:1.5px solid var(--sp-edge);background:radial-gradient(closest-side,var(--stone) 76%,transparent 78%),repeating-conic-gradient(var(--umbra) 0 2deg,var(--stone) 2deg 30deg)}
.sp-sundial-timeline-pin{position:absolute;inset-inline-start:45px;top:6px;width:18px;height:18px;border-radius:50%;background:var(--sp-2);border:3px solid var(--umbra)}
.sp-sundial-timeline-cast{position:absolute;inset-inline-end:13px;top:5px;width:56px;height:20px;transform-origin:calc(50% + var(--way)*50%) 50%;background:linear-gradient(calc(var(--way)*-90deg),color-mix(in oklab,var(--umbra) 90%,transparent) 35%,color-mix(in oklab,var(--umbra) 20%,transparent));clip-path:polygon(100% 0,0 38%,0 62%,100% 100%);scale:.62 1}
[dir=rtl] .sp-sundial-timeline-cast{clip-path:polygon(0 0,100% 38%,100% 62%,0 100%)}
.sp-sundial-timeline-when{font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
.sp-sundial-timeline-title{display:block;font-size:18px;font-weight:750;line-height:1.25}
.sp-sundial-timeline-text{margin-top:4px;font-size:14px;line-height:1.5;color:color-mix(in oklab,var(--sp-ink) 82%,transparent)}
@supports (animation-timeline:view()){
@media (prefers-reduced-motion:no-preference){
.sp-sundial-timeline-shade{display:block;animation:sp-sundial-timeline-fall linear both;animation-timeline:${LINE}}
.sp-sundial-timeline-cast{animation:sp-sundial-timeline-swing linear both;animation-timeline:${LINE};animation-range:cover -76px cover 108px}
}}
@keyframes sp-sundial-timeline-fall{to{clip-path:inset(0)}}
@keyframes sp-sundial-timeline-swing{from{rotate:calc(var(--way)*-78deg);scale:1.12 1}50%{rotate:0deg;scale:.5 1}to{rotate:calc(var(--way)*78deg);scale:1.12 1}}
@media (forced-colors:active){.sp-sundial-timeline-cast{display:none}.sp-sundial-timeline-pin{background:CanvasText}}
`;

export interface SundialTimelineProps extends Omit<ComponentProps<'ol'>, 'children'> {
  /** What happened, oldest first. */
  items: readonly { when: string; title: string; text: string }[];
}

/**
 * A timeline kept by the sun. The edge of the shade falls down it as you
 * scroll, and each marker casts a short shadow that swings round as the edge
 * reaches and passes it.
 */
export function SundialTimeline({ items, className, ...props }: SundialTimelineProps) {
  return (
    <>
      <Style name="sundial-timeline">{css}</Style>
      <ol {...props} className={classes('sp sp-sundial-timeline', className)}>
        {items.map(({ when, title, text }) => (
          <li key={title} className="sp-sundial-timeline-row">
            <span className="sp-sundial-timeline-shade" aria-hidden="true" />
            <span className="sp-sundial-timeline-dial" aria-hidden="true">
              <span className="sp-sundial-timeline-face" />
              <span className="sp-sundial-timeline-cast" />
              <span className="sp-sundial-timeline-pin" />
            </span>
            <div>
              <span className="sp-sundial-timeline-when">{when}</span>
              <strong className="sp-sundial-timeline-title">{title}</strong>
              <p className="sp-sundial-timeline-text">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
