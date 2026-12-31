'use client';

import { useRef, useState, type ComponentProps } from 'react';
import { animate } from '../kit/spring.ts';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-cookie-cutter{position:relative;display:grid;justify-items:center;gap:56px;width:min(100%,320px);padding:44px 16px 20px;border-radius:16px;background:var(--sp-card)}
.sp-cookie-cutter-stage{position:relative;direction:ltr}
.sp-cookie-cutter-code{display:block;padding:14px 20px;border-radius:14px;background:var(--sp-soft);font:700 22px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.04em;white-space:nowrap}
.sp-cookie-cutter-slab{position:absolute;inset:0;background:var(--sp-card);border:1px solid var(--sp-edge);border-bottom-width:4px;opacity:0;pointer-events:none}
.sp-cookie-cutter-blade{position:absolute;inset:-5px;border-radius:19px;border:4px solid var(--sp-edge);box-shadow:inset 0 0 0 1.5px var(--sp-card),0 0 0 1px var(--sp-ink),inset 0 0 0 2.5px var(--sp-ink);opacity:0;pointer-events:none}
.sp-cookie-cutter-blade::before{content:'';position:absolute;bottom:100%;left:50%;width:74px;height:18px;translate:-50% 0;border:4px solid var(--sp-edge);border-bottom:0;border-radius:40px 40px 0 0}
.sp-cookie-cutter-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%}
.sp-cookie-cutter-chip{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 14px 0 12px;border-radius:999px;border:1.5px dashed var(--sp-edge);font-size:14px;font-weight:600;color:var(--sp-quiet);transition:border-color 200ms,color 200ms,background-color 200ms}
.sp-cookie-cutter[data-copied] .sp-cookie-cutter-chip{border-style:solid;border-color:var(--sp-tone);background:var(--sp-tone-soft);color:var(--sp-ink)}
.sp-cookie-cutter-button{min-height:44px;padding:0 20px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;white-space:nowrap;transition:scale var(--sp-press)}
.sp-cookie-cutter-button:active{scale:.95}
@media (prefers-reduced-motion:reduce){.sp-cookie-cutter-chip,.sp-cookie-cutter-button{transition:none}}
@media (forced-colors:active){.sp-cookie-cutter-blade{border-color:CanvasText}}
`;

export interface CookieCutterProps extends ComponentProps<'div'> {
  /** What gets copied. */
  code: string;
  /** Text of the button. */
  action?: string;
  /** Text of the clipboard chip before. */
  clipboard?: string;
  /** Text of the clipboard chip after. */
  copied?: string;
}

/** Copy brings a metal cutter down round the code. It lifts out an identical slab, which drops into the clipboard and leaves the original where it was. */
export function CookieCutter({ code, action = 'Copy code', clipboard = 'Clipboard', copied = 'Copied', className, ...props }: CookieCutterProps) {
  const [done, setDone] = useState(false);
  const [said, setSaid] = useState('');
  const original = useRef<HTMLElement>(null);
  const slab = useRef<HTMLElement>(null);
  const blade = useRef<HTMLSpanElement>(null);
  const chip = useRef<HTMLSpanElement>(null);
  const running = useRef<Animation[]>([]);
  const timer = useRef(0);

  const copy = (): void => {
    void navigator.clipboard?.writeText(code).catch(() => {});
    running.current.forEach((animation) => animation.cancel());
    window.clearTimeout(timer.current);
    setDone(false);
    setSaid('');
    const from = original.current?.getBoundingClientRect();
    const to = chip.current?.getBoundingClientRect();
    if (!from || !to) return;
    // Where the slab has to travel to end up in the clipboard.
    const dx = to.x + to.width / 2 - (from.x + from.width / 2);
    const dy = to.y + to.height / 2 - (from.y + from.height / 2);
    const lifted = '0 -26px';
    const played = [
      animate(blade.current, { translate: ['0 -34px', '0 -18px', '0 0', '0 1px', lifted, '0 -70px'], scale: ['1.12', '1.07', '1', '.985', '1.01', '1.04'], opacity: [0, 1, 1, 1, 1, 0], offset: [0, 0.14, 0.3, 0.44, 0.68, 1] }, { duration: 760, easing: 'ease-in-out', fill: 'both' }),
      animate(original.current, { scale: ['1', '1', '.96', '1.015', '1'], offset: [0, 0.3, 0.45, 0.7, 1] }, { duration: 640, easing: 'ease-out' }),
      animate(
        slab.current,
        {
          translate: ['0 0', '0 0', lifted, '0 -32px', `${dx}px ${dy}px`],
          scale: ['1', '1', '1.04', '1.04', '.28'],
          rotate: ['0deg', '0deg', '-2deg', '-4deg', '5deg'],
          opacity: [0, 1, 1, 1, 0.9],
          boxShadow: ['0 0 0 #0000', '0 0 0 #0000', '0 22px 24px #0000002e', '0 26px 28px #00000026', '0 4px 6px #00000020'],
          offset: [0, 0.34, 0.55, 0.66, 1],
        },
        { duration: 1100, easing: 'cubic-bezier(.45,0,.4,1)' },
      ),
    ];
    running.current = played.filter((animation): animation is Animation => !!animation);
    const land = (): void => {
      setDone(true);
      setSaid(`${copied}: ${code}`);
      animate(chip.current, { scale: ['1', '1.14 .86', '.96 1.05', '1'] }, { spring: 'loose' });
    };
    timer.current = window.setTimeout(land, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1060);
  };

  return (
    <>
      <Style name="cookie-cutter">{css}</Style>
      <div {...props} className={classes('sp sp-cookie-cutter', className)} data-copied={done || undefined}>
        <span className="sp-cookie-cutter-stage">
          <code ref={original} className="sp-cookie-cutter-code">
            {code}
          </code>
          <code ref={slab} className="sp-cookie-cutter-code sp-cookie-cutter-slab" aria-hidden="true">
            {code}
          </code>
          <span ref={blade} className="sp-cookie-cutter-blade" aria-hidden="true" />
        </span>
        <div className="sp-cookie-cutter-foot">
          <span ref={chip} className="sp-cookie-cutter-chip">
            <svg width="16" height="18" viewBox="0 0 16 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 2.5H2.5V17h11V2.5H11M5 1h6v3.5H5z" />
              {done && <path d="M5 11l2 2 4-4" />}
            </svg>
            {done ? copied : clipboard}
          </span>
          <button type="button" className="sp-cookie-cutter-button" onClick={copy}>
            {action}
          </button>
        </div>
        <span role="status" className="sp-sr">
          {said}
        </span>
      </div>
    </>
  );
}
