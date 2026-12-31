'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { hash } from '../kit/random.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-strandline-feed{position:relative;width:min(100%,340px);overflow:clip;padding:4px 0}
.sp-strandline-feed ul{display:grid;gap:8px;transition:translate var(--sp-settle)}
.sp-strandline-feed-post{position:relative;isolation:isolate;padding:10px 14px;border-radius:12px;background:var(--sp-card);font-size:14px;line-height:1.4}
.sp-strandline-feed-who{display:flex;justify-content:space-between;gap:8px;font-weight:700}
.sp-strandline-feed-who span+span{font-weight:500;color:var(--sp-quiet)}
.sp-strandline-feed-new li{animation:sp-strandline-feed-wash 1500ms both;animation-delay:calc(var(--i)*520ms + 150ms)}
/* The water itself: a sheet with a ragged edge of foam that runs past the post and draws back. */
.sp-strandline-feed-water{position:absolute;inset-inline:-8px;bottom:-20px;z-index:-1;height:74px;opacity:0;pointer-events:none;animation:sp-strandline-feed-surge 1500ms both;animation-delay:calc(var(--i)*520ms + 150ms)}
.sp-strandline-feed-water svg{width:100%;height:100%;overflow:visible}
.sp-strandline-feed-water path:first-child{fill:var(--sp-tone);opacity:.16}
.sp-strandline-feed-water path+path{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round;vector-effect:non-scaling-stroke}
@keyframes sp-strandline-feed-wash{0%{translate:0 -90px;opacity:0;animation-timing-function:cubic-bezier(.25,.6,.4,1)}12%{opacity:1}46%{translate:0 12px;animation-timing-function:cubic-bezier(.5,0,.5,1)}72%{translate:0 -3px}100%{translate:0 0;opacity:1}}
@keyframes sp-strandline-feed-surge{0%{translate:0 -110px;opacity:0;animation-timing-function:cubic-bezier(.25,.6,.4,1)}10%{opacity:1}48%{translate:0 8px;opacity:1;animation-timing-function:cubic-bezier(.5,0,.6,1)}92%{opacity:0}100%{translate:0 -6px;opacity:0}}
.sp-strandline-feed-line{position:relative;z-index:1;display:flex;align-items:center;justify-content:center;height:52px;background:linear-gradient(transparent 10px,var(--sp-paper) 10px 42px,transparent 42px);transition:translate var(--sp-settle)}
.sp-strandline-feed-shells{position:absolute;inset-block:12px;inset-inline:0;display:flex;justify-content:space-between;align-items:center}
.sp-strandline-feed-shells svg{width:19px;height:19px;flex:none;fill:var(--sp-soft);stroke:var(--sp-ink);stroke-width:1.3;stroke-linejoin:round;stroke-linecap:round;animation:sp-strandline-feed-nudge 700ms ease-out both;animation-delay:calc(var(--last)*520ms + 820ms + var(--n)*25ms)}
@keyframes sp-strandline-feed-nudge{35%{translate:0 5px;rotate:18deg}70%{translate:0 -1px;rotate:-5deg}}
.sp-strandline-feed .sp-strandline-feed-mark{position:relative;min-height:32px;padding:0 14px;border-radius:999px;border:1.5px solid var(--sp-ink);background:var(--sp-paper);font-size:13px;font-weight:650;transition:scale var(--sp-press)}
.sp-strandline-feed-mark:active{scale:.95}
.sp-strandline-feed-old li{background:transparent;border:1.5px solid var(--sp-line);color:var(--sp-quiet)}
.sp-strandline-feed[data-read] .sp-strandline-feed-new{translate:0 44px}
.sp-strandline-feed[data-read] .sp-strandline-feed-line{translate:0 calc(var(--rise)*-1)}
@media (prefers-reduced-motion:reduce){.sp-strandline-feed *{animation:none!important;transition:none!important}}
@media (forced-colors:active){.sp-strandline-feed-post{border:1px solid CanvasText}}
`;

/** A scallop, a whelk and a pebble, each drawn in a square of 16. */
const SHELLS = ['M8 14 2 7c1-6 11-6 12 0ZM8 14V4M8 14 5 4.500M8 14l3-9.500', 'M3 12C1 6 7 1 12 4s2 10-3 9-4-6 0-6 3 3 1 3', 'M2 10c0-4 9-6 12-2s-2 6-6 6-6-1-6-4Z'];

export interface StrandlineFeedProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Posts that came in since last time, newest first. */
  fresh: readonly { who: string; when: string; text: string }[];
  /** Posts that were read before, newest first. */
  seen: readonly { who: string; when: string; text: string }[];
  /** On the line between them. */
  label?: string;
  /** On the line once everything is read. */
  readLabel?: string;
}

/**
 * A feed with a strandline of shells where you stopped reading. New posts wash
 * in above it in waves, and the line stays put until you say you have passed it.
 */
export function StrandlineFeed({ fresh, seen, label = 'You stopped here', readLabel = 'All caught up', className, style, ...props }: StrandlineFeedProps) {
  const [rise, setRise] = useState<number>();
  const above = useRef<HTMLUListElement>(null);
  const posts = (list: StrandlineFeedProps['fresh'], wet: boolean) =>
    list.map(({ who, when, text }, index) => (
      // The oldest of the new ones arrives first and lies lowest.
      <li key={who + when} className="sp-strandline-feed-post" style={vars({ '--i': list.length - 1 - index })}>
        <p className="sp-strandline-feed-who">
          <span>{who}</span>
          <span>{when}</span>
        </p>
        <p>{text}</p>
        {wet && (
          <span className="sp-strandline-feed-water" aria-hidden="true">
            <svg viewBox="0 0 100 74" preserveAspectRatio="none">
              <path d="M0 0H100V60C92 74 84 52 72 62S52 76 42 63 22 54 14 66 3 66 0 60Z" />
              <path d="M0 60C3 66 6 78 14 66S32 50 42 63s18 9 30-1 20 12 28-2" />
            </svg>
          </span>
        )}
      </li>
    ));

  return (
    <>
      <Style name="strandline-feed">{css}</Style>
      <div {...props} className={classes('sp sp-strandline-feed', className)} data-read={rise === undefined ? undefined : ''} style={{ ...vars({ '--rise': `${rise ?? 0}px`, '--last': fresh.length - 1 }), ...style }}>
        <ul ref={above} className="sp-strandline-feed-new">
          {posts(fresh, true)}
        </ul>
        <div className="sp-strandline-feed-line">
          <span className="sp-strandline-feed-shells" aria-hidden="true">
            {Array.from({ length: 13 }, (_, index) => (
              <svg
                key={index}
                viewBox="0 0 16 16"
                style={{ ...vars({ '--n': index }), transform: `translateY(${(Math.sin(index * 1.1) * 6).toFixed(2)}px) rotate(${Math.round(hash(index, 4) * 70 - 35)}deg)`, visibility: index > 2 && index < 10 ? 'hidden' : undefined }}
              >
                <path d={SHELLS[Math.floor(hash(index, 9) * 3)]} />
              </svg>
            ))}
          </span>
          <button type="button" className="sp-strandline-feed-mark" aria-pressed={rise !== undefined} onClick={() => setRise(rise === undefined ? above.current!.offsetHeight : undefined)}>
            {rise === undefined ? label : readLabel}
          </button>
        </div>
        <ul className="sp-strandline-feed-old">{posts(seen, false)}</ul>
      </div>
    </>
  );
}
