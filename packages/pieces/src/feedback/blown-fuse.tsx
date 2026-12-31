'use client';

import { useId, useState, type ComponentProps } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-blown-fuse{display:grid;gap:14px;justify-items:center;width:min(100%,320px);padding:20px 16px 16px;border-radius:16px;background:var(--sp-card);text-align:center}
.sp-blown-fuse svg{width:100%;overflow:visible}
.sp-blown-fuse-wire{fill:none;stroke:var(--sp-ink);stroke-width:2.5;stroke-linecap:round;stroke-dasharray:110 120;transition:stroke 200ms}
.sp-blown-fuse-glow{fill:none;stroke:var(--sp-8);stroke-width:9;stroke-linecap:round;opacity:0;filter:blur(4px)}
.sp-blown-fuse-smoke,.sp-blown-fuse-spark,.sp-blown-fuse-drop{opacity:0}
.sp-blown-fuse[data-state=busy] .sp-blown-fuse-wire{animation:sp-blown-fuse-heat var(--wait) cubic-bezier(.6,0,1,1) both}
.sp-blown-fuse[data-state=busy] .sp-blown-fuse-glow{animation:sp-blown-fuse-glow var(--wait) cubic-bezier(.6,0,1,1) both}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-half{animation:sp-blown-fuse-part var(--sp-loose) both}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-half-end{animation-name:sp-blown-fuse-part-end}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-wire{stroke-dasharray:96 120}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-drop{animation:sp-blown-fuse-drop .5s cubic-bezier(.5,0,1,1) both}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-spark{animation:sp-blown-fuse-spark .35s ease-out both}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-smoke{animation:sp-blown-fuse-smoke .9s var(--sp-out) .05s both}
.sp-blown-fuse[data-state=failed] .sp-blown-fuse-shake{animation:sp-blown-fuse-shake .3s linear}
.sp-blown-fuse-old{opacity:0;animation:sp-blown-fuse-out .34s cubic-bezier(.5,0,1,.5) both}
.sp-blown-fuse .sp-blown-fuse-old .sp-blown-fuse-wire{animation:none;stroke-dasharray:96 120}
.sp-blown-fuse .sp-blown-fuse-old .sp-blown-fuse-glow{animation:none}
.sp-blown-fuse .sp-blown-fuse-old .sp-blown-fuse-half{animation:none;rotate:24deg}
.sp-blown-fuse .sp-blown-fuse-old .sp-blown-fuse-half-end{rotate:-17deg}
.sp-blown-fuse .sp-blown-fuse-old .sp-blown-fuse-smoke{animation:none;opacity:.5}
.sp-blown-fuse-new[data-swap]{animation:sp-blown-fuse-in .5s .22s both}
.sp-blown-fuse p{min-height:2.8em;line-height:1.4;font-size:15px}
.sp-blown-fuse[data-state=failed] p{color:var(--sp-bad-ink);font-weight:600}
.sp-blown-fuse-button{min-height:44px;padding:0 22px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;transition:scale var(--sp-press),opacity 150ms}
.sp-blown-fuse-button:active{scale:.95}
.sp-blown-fuse-button[aria-disabled=true]{opacity:.5}
@keyframes sp-blown-fuse-heat{35%{stroke:var(--sp-8)}100%{stroke:var(--sp-2);stroke-width:4}}
@keyframes sp-blown-fuse-glow{30%{opacity:.25}100%{opacity:1}}
@keyframes sp-blown-fuse-part{0%{rotate:0deg}100%{rotate:24deg}}
@keyframes sp-blown-fuse-part-end{0%{rotate:0deg}100%{rotate:-17deg}}
@keyframes sp-blown-fuse-drop{0%{opacity:1;translate:0 0}80%{opacity:1;translate:3px 21px;scale:1}100%{opacity:1;translate:3px 21px;scale:1.5 .5}}
@keyframes sp-blown-fuse-spark{0%{opacity:1;scale:.3}60%{opacity:1;scale:1.15}100%{opacity:0;scale:1.3}}
@keyframes sp-blown-fuse-smoke{0%{opacity:0;scale:.3;translate:0 8px}30%{opacity:.75}100%{opacity:.5;scale:1;translate:0 -4px}}
@keyframes sp-blown-fuse-shake{20%{translate:-4px 1px}45%{translate:3px -1px}70%{translate:-1px 0}}
@keyframes sp-blown-fuse-out{0%{opacity:1;translate:0 0;rotate:0deg}40%{opacity:1;translate:0 -30px}100%{opacity:0;translate:70px -54px;rotate:14deg}}
@keyframes sp-blown-fuse-in{0%{opacity:0;translate:0 -52px}20%{opacity:1}52%{translate:0 -18px}72%{translate:0 4px;animation-timing-function:ease-out}86%{translate:0 -1px}100%{opacity:1;translate:0 0}}
@media (prefers-reduced-motion:reduce){
.sp-blown-fuse *{animation-duration:1ms!important;animation-delay:0s!important}
.sp-blown-fuse-old{display:none}
.sp-blown-fuse-button{transition:none}
}
@media (forced-colors:active){.sp-blown-fuse-wire{stroke:CanvasText}}
`;

/** One glass cartridge with its wire, or what is left of it. */
function Cartridge({ smudge }: { smudge: string }) {
  return (
    <>
      <rect x="54" y="22" width="212" height="56" rx="10" fill="var(--sp-tone-soft)" fillOpacity=".45" stroke="var(--sp-edge)" strokeWidth="1.5" />
      <ellipse className="sp-blown-fuse-smoke" cx="160" cy="42" rx="56" ry="24" fill={`url(#${smudge})`} style={{ transformOrigin: '160px 46px' }} />
      <ellipse className="sp-blown-fuse-smoke" cx="186" cy="36" rx="28" ry="17" fill={`url(#${smudge})`} style={{ transformOrigin: '170px 46px' }} />
      <path className="sp-blown-fuse-glow" d="M64 50H256" />
      <g className="sp-blown-fuse-half" style={{ transformOrigin: '64px 50px' }}>
        <path className="sp-blown-fuse-wire" d="M64 50q14 -7 28 0t28 0t20 0t20 0" />
      </g>
      <g className="sp-blown-fuse-half sp-blown-fuse-half-end" style={{ transformOrigin: '256px 50px' }}>
        <path className="sp-blown-fuse-wire" d="M256 50q-14 7 -28 0t-28 0t-20 0t-20 0" />
      </g>
      <circle className="sp-blown-fuse-drop" cx="158" cy="52" r="3.5" fill="var(--sp-ink)" style={{ transformOrigin: '158px 52px' }} />
      <path className="sp-blown-fuse-spark" d="M160 36V26M160 64v10M146 41l-9 -8M174 41l9 -8M146 59l-9 8M174 59l9 8" stroke="var(--sp-8)" strokeWidth="3" strokeLinecap="round" style={{ transformOrigin: '160px 50px' }} />
      <path d="M66 29h188" stroke="var(--sp-card)" strokeWidth="5" strokeLinecap="round" opacity=".85" />
      {[30, 256].map((x) => (
        <g key={x}>
          <rect x={x} y="18" width="34" height="64" rx="7" fill="var(--sp-soft)" stroke="var(--sp-ink)" strokeWidth="1.5" />
          <path d={`M${x + 9} 19v62M${x + 25} 19v62`} stroke="var(--sp-edge)" strokeWidth="1.5" />
          <path d={`M${x + 17} 23v54`} stroke="var(--sp-card)" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

export interface BlownFuseProps extends ComponentProps<'div'> {
  /** Makes the request. A rejection blows the fuse. */
  request: () => Promise<unknown>;
  /** Text of the button before the first try. */
  action?: string;
  /** Text of the button once the fuse has blown. */
  retry?: string;
  /** Said when the request failed. */
  failed?: string;
  /** Said when it worked. */
  done?: string;
  /** How long a request usually takes, in milliseconds. The wire heats over this time. */
  wait?: number;
}

/** When a request fails, the wire in a glass fuse glows, parts in the middle and leaves smoke on the glass. Retry pushes in a fresh cartridge. */
export function BlownFuse({ request, action = 'Sync stock', retry = 'Replace and retry', failed = 'The warehouse did not answer. Nothing was changed.', done = 'Stock is up to date.', wait = 900, className, ...props }: BlownFuseProps) {
  const [state, setState] = useState<'ready' | 'busy' | 'failed' | 'ok'>('ready');
  const [cartridge, setCartridge] = useState(0);
  const smudge = useId();

  const run = async (): Promise<void> => {
    if (state === 'busy') return;
    if (state === 'failed') setCartridge((n) => n + 1);
    setState('busy');
    try {
      await request();
      setState('ok');
    } catch {
      setState('failed');
    }
  };

  return (
    <>
      <Style name="blown-fuse">{css}</Style>
      <div {...props} className={classes('sp sp-blown-fuse', className)} data-state={state} style={{ ['--wait' as string]: `${wait}ms`, ...props.style }}>
        <svg viewBox="0 0 320 104" aria-hidden="true">
          <radialGradient id={smudge}>
            <stop offset="0" stopColor="var(--sp-ink)" stopOpacity=".75" />
            <stop offset=".6" stopColor="var(--sp-ink)" stopOpacity=".3" />
            <stop offset="1" stopColor="var(--sp-ink)" stopOpacity="0" />
          </radialGradient>
          {/* The clips that hold it. */}
          <path d="M22 96h276" stroke="var(--sp-ink)" strokeWidth="5" strokeLinecap="round" />
          <g className="sp-blown-fuse-shake">
            {cartridge > 0 && (
              // The blown one, on its way out.
              <g key={`old ${cartridge}`} className="sp-blown-fuse-old">
                <Cartridge smudge={smudge} />
              </g>
            )}
            <g key={cartridge} className="sp-blown-fuse-new" data-swap={cartridge > 0 || undefined}>
              <Cartridge smudge={smudge} />
            </g>
          </g>
          {[47, 273].map((x) => (
            <path key={x} d={`M${x - 11} 96V74q0 -6 5 -6M${x + 11} 96V74q0 -6 -5 -6`} fill="none" stroke="var(--sp-ink)" strokeWidth="4" strokeLinecap="round" />
          ))}
        </svg>
        <p role="status">{state === 'failed' ? failed : state === 'ok' ? done : state === 'busy' ? 'Syncing stock' : 'Stock was last synced at 08:15.'}</p>
        <button type="button" className="sp-blown-fuse-button" aria-disabled={state === 'busy'} onClick={run}>
          {state === 'failed' ? retry : action}
        </button>
      </div>
    </>
  );
}
