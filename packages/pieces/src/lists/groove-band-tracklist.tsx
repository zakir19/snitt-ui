'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-groove-band-tracklist{position:relative;width:min(100%,360px);padding:14px;padding-inline-end:46px;border-radius:18px;background:var(--sp-card);overflow:clip}
.sp-groove-band-tracklist-side{display:flex;flex-direction:column;gap:9px;height:var(--height);padding:9px 0;border-radius:10px;background:repeating-linear-gradient(#0e0e10 0 1px,#232327 1px 2px);box-shadow:inset 0 0 0 1px #45454c}
.sp-groove-band-tracklist-side{position:relative}
/* Light lies across a record in one broad streak. */
.sp-groove-band-tracklist-side::after{content:'';position:absolute;inset:0;border-radius:inherit;background:linear-gradient(118deg,transparent 22%,#ffffff1f 38%,transparent 50%,transparent 66%,#ffffff12 78%,transparent 90%);pointer-events:none}
.sp-groove-band-tracklist-track{position:relative;display:flex;min-height:36px}
.sp-groove-band-tracklist .sp-groove-band-tracklist-band{position:relative;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:0 14px;background:repeating-linear-gradient(#141417 0 1.5px,#2e2e34 1.5px 3px);color:#f4f4f5;font-size:14px;font-weight:600;text-align:start;overflow:clip;transition:filter 160ms}
.sp-groove-band-tracklist-band:hover{filter:brightness(1.35)}
.sp-groove-band-tracklist-band:focus-visible{outline-offset:-4px}
.sp-groove-band-tracklist-band>span{position:relative;text-shadow:0 0 4px #000,0 0 4px #000}
.sp-groove-band-tracklist-time{font-weight:500;font-size:13px;color:#c4c4cb;font-variant-numeric:tabular-nums}
/* What has been played takes the light. */
.sp-groove-band-tracklist-band::before{content:'';position:absolute;inset:0;background:color-mix(in oklab,var(--sp-tone) 75%,transparent);scale:1 0;transform-origin:top;transition:scale 200ms}
.sp-groove-band-tracklist-band[aria-pressed=true]{background:repeating-linear-gradient(#1f1f24 0 1.5px,#45454e 1.5px 3px)}
.sp-groove-band-tracklist-band[aria-pressed=true]::before{scale:1 1;transition:scale var(--long) linear 900ms}
.sp-groove-band-tracklist-rail{position:absolute;inset-block:22px;inset-inline-end:19px;width:8px;border-radius:4px;background:var(--sp-soft);border:1px solid var(--sp-edge)}
.sp-groove-band-tracklist-arm{position:absolute;top:0;inset-inline-end:11px;width:24px;height:0;pointer-events:none}
.sp-groove-band-tracklist-arm::before{content:'';position:absolute;top:-11px;inset-inline-start:0;width:24px;height:22px;border-radius:7px;background:var(--sp-ink)}
.sp-groove-band-tracklist-rod{position:absolute;top:-3px;inset-inline-end:12px;width:150px;height:6px;border-radius:3px;background:linear-gradient(#f2f2f4,#8e8e96);box-shadow:0 2px 3px #0009;translate:var(--in) 0}
.sp-groove-band-tracklist-rod::after{content:'';position:absolute;top:-6px;inset-inline-start:-4px;width:18px;height:18px;border-radius:5px;background:var(--sp-tone);box-shadow:0 0 0 2px #f4f4f5,0 3px 5px #000a}
.sp-groove-band-tracklist-arm{--in:128px}
[dir=rtl] .sp-groove-band-tracklist-arm{--in:-128px}
.sp-groove-band-tracklist-arm[data-on]{--in:0px}
@media (prefers-reduced-motion:reduce){.sp-groove-band-tracklist-band[aria-pressed=true]::before{transition:none;scale:1 0}.sp-groove-band-tracklist-band[aria-pressed=true]{box-shadow:inset 0 0 0 2px var(--sp-tone)}}
@media (forced-colors:active){.sp-groove-band-tracklist-band{border:1px solid ButtonText}.sp-groove-band-tracklist-band[aria-pressed=true]{border-width:4px}}
`;

export interface GrooveBandTracklistProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The tracks of one side, in order. */
  tracks: readonly { title: string; seconds: number }[];
  /** Height of the side in pixels. */
  height?: number;
  /** Called with the chosen track, or -1 when the arm goes back. */
  onPick?: (index: number) => void;
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/**
 * A tracklist pressed as one record side: each band is as tall as its track is
 * long. Pick one and the arm lifts, travels and settles on its lead-in.
 */
export function GrooveBandTracklist({ tracks, height = 300, onPick, className, style, ...props }: GrooveBandTracklistProps) {
  const [picked, setPicked] = useState(-1);
  const arm = useRef<HTMLSpanElement>(null);
  const root = useRef<HTMLDivElement>(null);

  const pick = (index: number) => {
    const next = index === picked ? -1 : index;
    setPicked(next);
    onPick?.(next);
    const needle = arm.current;
    const box = root.current;
    if (!needle || !box) return;
    const lead = next < 0 ? 24 : box.querySelectorAll<HTMLElement>('li')[next]!.getBoundingClientRect().top - box.getBoundingClientRect().top - 4.5;
    const from = getComputedStyle(needle).translate.split(' ')[1] ?? getComputedStyle(needle).getPropertyValue('--at');
    const rod = needle.firstElementChild!;
    // Read where the rod is before it is told where to go.
    const out = getComputedStyle(rod).translate.split(' ')[0]!;
    needle.style.translate = `0 ${lead}px`;
    needle.toggleAttribute('data-on', next >= 0);
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const way = getComputedStyle(box).direction === 'rtl' ? -1 : 1;
    // Three legs: up off the record, across to the new band, down on its lead-in.
    const start = Number.parseFloat(from) || 24;
    needle.animate({ translate: [`0 ${start}px`, `0 ${start}px`, `0 ${lead}px`, `0 ${lead}px`], offset: [0, 0.2, 0.72, 1], easing: 'ease-in-out' }, { duration: 900 });
    rod.animate(
      { translate: [`${out} 0`, `${out} -9px`, `${next < 0 ? 128 * way : 0}px -9px`, `${next < 0 ? 128 * way : 0}px 0`], scale: ['1', '1.04', '1.04', '1'], filter: ['drop-shadow(0 0 0 #0000)', 'drop-shadow(0 12px 4px #0008)', 'drop-shadow(0 12px 4px #0008)', 'drop-shadow(0 0 0 #0000)'], offset: [0, 0.2, 0.74, 1], easing: 'ease-in-out' },
      { duration: 900 },
    );
  };

  return (
    <>
      <Style name="groove-band-tracklist">{css}</Style>
      <div {...props} ref={root} className={classes('sp sp-groove-band-tracklist', className)} style={{ ...vars({ '--height': `${height}px` }), ...style }}>
        <ol className="sp-groove-band-tracklist-side">
          {tracks.map(({ title, seconds }, index) => (
            <li key={title} className="sp-groove-band-tracklist-track" style={{ flex: `${seconds} 1 0` }}>
              <button type="button" className="sp-groove-band-tracklist-band" aria-pressed={picked === index} style={vars({ '--long': `${seconds}s` })} onClick={() => pick(index)}>
                <span>{title}</span>
                <span className="sp-groove-band-tracklist-time">{clock(seconds)}</span>
              </button>
            </li>
          ))}
        </ol>
        <span className="sp-groove-band-tracklist-rail" aria-hidden="true" />
        <span ref={arm} className="sp-groove-band-tracklist-arm" style={{ translate: '0 24px' }} aria-hidden="true">
          <span className="sp-groove-band-tracklist-rod" />
        </span>
      </div>
    </>
  );
}
