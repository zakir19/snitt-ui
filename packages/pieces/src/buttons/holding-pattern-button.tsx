'use client';

import { useEffect, useEffectEvent, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

/** The most slips that are drawn. The count beside them has no limit. */
const STACK = 6;

// lint-ok: physical - the holding pattern is a drawn place, mirrored as a whole for right to left
const css = `
.sp-holding-pattern-button{--d:1;position:relative;display:inline-flex;flex-direction:column;align-items:center;gap:14px;width:288px;color:var(--sp-ink)}
[dir=rtl] .sp-holding-pattern-button{--d:-1}
.sp-holding-pattern-button-sky{position:relative;width:288px;height:96px;direction:ltr}
.sp-holding-pattern-button button{position:absolute;inset-inline-start:8px;top:22px;min-width:150px;min-height:52px;padding:0 20px;border:1px solid transparent;border-radius:12px;background:var(--sp-ink);color:var(--sp-paper);font-size:17px;font-weight:650;transition:scale var(--sp-press)}
[dir=rtl] .sp-holding-pattern-button button{inset-inline-start:auto;inset-inline-end:8px}
.sp-holding-pattern-button button:active{scale:.96}
.sp-holding-pattern-button-track{position:absolute;left:168px;top:12px;width:112px;height:72px;fill:none;stroke:var(--sp-edge);stroke-width:1.5;stroke-dasharray:4 5;opacity:0;transition:opacity 250ms}
.sp-holding-pattern-button[data-holding] .sp-holding-pattern-button-track{opacity:1}
[dir=rtl] .sp-holding-pattern-button-track{left:8px;scale:-1 1}
.sp-holding-pattern-button-slip{z-index:1;position:absolute;left:0;top:0;width:34px;height:23px;border:2px solid var(--sp-tone);border-radius:4px;background:linear-gradient(var(--sp-tone),var(--sp-tone)) 5px 6px/20px 2px no-repeat,linear-gradient(var(--sp-edge),var(--sp-edge)) 5px 12px/13px 2px no-repeat,var(--sp-card);offset-path:path('M206 14H246A34 34 0 0 1 246 82H206A34 34 0 0 1 206 14Z');offset-rotate:auto;animation:sp-holding-pattern-button-circle 3600ms linear calc(var(--i)*-600ms) infinite,sp-holding-pattern-button-join 380ms var(--sp-out)}
[dir=rtl] .sp-holding-pattern-button-slip{offset-path:path('M42 14H82A34 34 0 0 1 82 82H42A34 34 0 0 1 42 14Z')}
@keyframes sp-holding-pattern-button-circle{from{offset-distance:0%}to{offset-distance:100%}}
@keyframes sp-holding-pattern-button-join{from{opacity:0;translate:calc(var(--d)*-120px) 0;scale:.5}}
.sp-holding-pattern-button-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;white-space:nowrap;min-height:40px;width:100%;padding:0 12px;border-radius:10px;background:var(--sp-card);font-size:14px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-holding-pattern-button-strip>span[role=status]{margin-inline-end:auto}
.sp-holding-pattern-button-strip i{width:8px;height:8px;border-radius:50%;background:var(--sp-good)}
.sp-holding-pattern-button[data-offline] .sp-holding-pattern-button-strip i{background:none;border:2px solid var(--sp-bad)}
.sp-holding-pattern-button-pads{display:flex;gap:3px}
.sp-holding-pattern-button-pads b{width:16px;height:12px;border-radius:3px;border:1.5px solid transparent;background:var(--sp-soft)}
.sp-holding-pattern-button-pads b[data-down]{border:1.5px solid var(--sp-good);background:linear-gradient(var(--sp-good),var(--sp-good)) center/7px 2px no-repeat;animation:sp-holding-pattern-button-touch var(--sp-loose)}
@keyframes sp-holding-pattern-button-touch{from{translate:0 -20px;scale:1.5;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-holding-pattern-button-slip{animation:none;offset-distance:calc(var(--i)*16.6%)}.sp-holding-pattern-button-pads b[data-down]{animation:none}.sp-holding-pattern-button button{transition:none}}
`;

export interface HoldingPatternButtonProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What a press does, such as “Send report”. */
  children: ReactNode;
  /** Whether there is a connection. Sends wait in the air while there is none. */
  online?: boolean;
  /** Called once for every send, when it can really go. */
  onSend?: () => void;
  /** Shown while offline, with {count} for how many wait. */
  waiting?: string;
  /** Shown while online, with {count} for how many have gone. */
  sent?: string;
}

/**
 * A send button for bad connections. Offline, each press puts a slip into a
 * holding pattern beside the button. When the line is back they peel off and
 * land one by one.
 */
export function HoldingPatternButton({ children, online = true, onSend, waiting = 'Offline. {count} waiting', sent = 'Online. {count} sent', className, ...props }: HoldingPatternButtonProps) {
  const [queue, setQueue] = useState<readonly number[]>([]);
  const [landed, setLanded] = useState(0);
  const next = useRef(0);
  const sky = useRef<HTMLDivElement>(null);
  const deliver = useEffectEvent(() => {
    onSend?.();
    setQueue((list) => list.slice(1));
    setLanded((count) => count + 1);
  });

  const first = queue[0];
  useEffect(() => {
    if (!online || first === undefined) return;
    const slip = sky.current?.querySelector<HTMLElement>(`[data-slip="${first}"]`);
    const pad = sky.current?.parentElement?.querySelectorAll('b')[Math.min(landed, STACK - 1)];
    let flight: Animation | undefined;
    if (slip && pad && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // It leaves the circle from wherever it is and comes down on its own pad.
      const from = slip.getBoundingClientRect();
      const to = pad.getBoundingClientRect();
      const origin = sky.current?.getBoundingClientRect() as DOMRect;
      const at = (box: DOMRect): string => `${box.x + box.width / 2 - origin.x - 17}px ${box.y + box.height / 2 - origin.y - 11.5}px`;
      slip.style.animation = 'none';
      slip.style.offsetPath = 'none';
      flight = slip.animate({ translate: [at(from), at(to)], scale: ['1', '0.6'] }, { duration: 430, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
    }
    const timer = setTimeout(deliver, 450);
    return () => {
      clearTimeout(timer);
      flight?.cancel();
      slip?.style.removeProperty('animation');
      slip?.style.removeProperty('offset-path');
    };
  }, [online, first, landed]);

  const text = (online ? sent : waiting).replace('{count}', String(online ? landed : queue.length));

  return (
    <>
      <Style name="holding-pattern-button">{css}</Style>
      <div {...props} className={classes('sp sp-holding-pattern-button', className)} data-offline={!online || undefined} data-holding={queue.length > 0 || undefined}>
        <div ref={sky} className="sp-holding-pattern-button-sky">
          <svg className="sp-holding-pattern-button-track" viewBox="168 12 112 72" aria-hidden="true">
            <path d="M206 14H246A34 34 0 0 1 246 82H206A34 34 0 0 1 206 14Z" />
          </svg>
          <button
            type="button"
            onClick={() => {
              next.current += 1;
              setQueue((list) => [...list, next.current]);
            }}
          >
            {children}
          </button>
          {queue.slice(0, STACK).map((id) => (
            <span key={id} data-slip={id} aria-hidden="true" className="sp-holding-pattern-button-slip" style={vars({ '--i': id % STACK })} />
          ))}
        </div>
        <span className="sp-holding-pattern-button-strip">
          <i aria-hidden="true" />
          <span role="status">{text}</span>
          <span className="sp-holding-pattern-button-pads" aria-hidden="true">
            {Array.from({ length: STACK }, (_, index) => (
              <b key={index} data-down={index < landed || undefined} />
            ))}
          </span>
        </span>
      </div>
    </>
  );
}
