'use client';

import { useRef, useState, type ComponentProps, type KeyboardEvent, type PointerEvent } from 'react';
import { spotOn } from '../kit/pointer.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-circling-coin{display:grid;justify-items:center;gap:10px;width:min(100%,360px)}
.sp-circling-coin-table{position:relative;width:min(100%,300px);aspect-ratio:1;touch-action:none;user-select:none;cursor:grab;border-radius:50%}
.sp-circling-coin-table:active{cursor:grabbing}
.sp-circling-coin svg{width:100%;height:100%;overflow:visible}
.sp-circling-coin-path{fill:none;stroke:var(--sp-line);stroke-width:1.5;stroke-dasharray:2 5;stroke-linecap:round}
.sp-circling-coin-gone{fill:none;stroke:var(--sp-tone);stroke-width:2.5;stroke-linecap:round}
.sp-circling-coin-metal{fill:light-dark(#c9ccd3,#aeb3bd);stroke:light-dark(#7d828d,#e4e7ec);stroke-width:1.5}
.sp-circling-coin-rim{fill:none;stroke:light-dark(#8b909b,#6f7580);stroke-width:3;stroke-dasharray:1.2 2.65}
.sp-circling-coin-gold .sp-circling-coin-metal{fill:light-dark(#e2b44e,#d8a63c);stroke:light-dark(#94701c,#f3d58d)}
.sp-circling-coin-gold .sp-circling-coin-rim{stroke:light-dark(#a57f27,#7d5c12)}
.sp-circling-coin text{fill:#1d1a14;font-size:26px;font-weight:800;text-anchor:middle;letter-spacing:-.03em}
.sp-circling-coin-mover{transform-box:view-box;transform-origin:0 0;rotate:var(--round);transition:rotate var(--glide,0s)}
.sp-circling-coin-face{transform-box:view-box;transform-origin:0 -103px;rotate:var(--round);transition:rotate var(--glide,0s)}
.sp-circling-coin p{text-align:center;font-size:15px;color:var(--sp-quiet);font-variant-numeric:tabular-nums}
.sp-circling-coin b{color:var(--sp-ink);font-weight:700}
@media (prefers-reduced-motion:reduce){.sp-circling-coin-mover,.sp-circling-coin-face{transition:none}}
`;

export interface CirclingCoinProps extends Omit<ComponentProps<'div'>, 'children' | 'onChange'> {
  /** What is written on both coins. */
  face?: string;
  /** What the coin is, for screen readers. */
  label?: string;
  /** Below it. `{round}` is the share of the way round, `{turns}` how often its face turned. */
  caption?: string;
}

/** Roll one coin around another without slipping, and its face turns twice before it is home. Nobody believes it until they try. */
export function CirclingCoin({ face = '1 kr', label = 'The coin on its way round', caption = 'Round by {round}. Its face has turned {turns}.', className, ...props }: CirclingCoinProps) {
  const table = useRef<HTMLDivElement>(null);
  const [round, setRound] = useState(0);
  const [glides, setGlides] = useState(false);
  const held = useRef<{ from: number; at: number } | null>(null);

  const angleOf = (event: PointerEvent): number => {
    const { x, y } = spotOn(table.current!, event);
    const { offsetWidth: size } = table.current!;
    return (Math.atan2(y - size / 2, x - size / 2) * 180) / Math.PI;
  };
  const down = (event: PointerEvent<HTMLDivElement>): void => {
    event.currentTarget.setPointerCapture(event.pointerId);
    held.current = { from: angleOf(event), at: round };
    setGlides(false);
  };
  const move = (event: PointerEvent): void => {
    if (!held.current) return;
    const angle = angleOf(event);
    // Always the short way from the last place, so it can pass the top.
    const step = ((angle - held.current.from + 540) % 360) - 180;
    held.current = { from: angle, at: held.current.at + step };
    setRound(Math.max(0, Math.min(360, held.current.at)));
  };
  const keys = (event: KeyboardEvent): void => {
    const next = { ArrowRight: round + 15, ArrowUp: round + 15, ArrowLeft: round - 15, ArrowDown: round - 15, Home: 0, End: 360 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    setGlides(true);
    setRound(Math.max(0, Math.min(360, next)));
  };

  const share = `${Math.round((round / 360) * 100)}%`;
  const turned = (round / 180).toFixed(1);
  const turns = { '0.0': '0 times', '1.0': 'once', '2.0': 'twice' }[turned] ?? `${turned} times`;
  const said = caption.replace('{round}', share).replace('{turns}', turns);
  const coin = (y: number) => (
    <>
      <circle className="sp-circling-coin-metal" cy={y} r="51" />
      <circle className="sp-circling-coin-rim" cy={y} r="47.5" />
      <path d={`M0 ${y - 39}l-6.5 11h13z`} fill="#1d1a14" />
      <text y={y + 13}>{face}</text>
    </>
  );
  return (
    <>
      <Style name="circling-coin">{css}</Style>
      <div {...props} className={classes('sp sp-circling-coin', className)}>
        <div
          ref={table}
          className="sp-circling-coin-table"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={360}
          aria-valuenow={Math.round(round)}
          aria-valuetext={said}
          onKeyDown={keys}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={() => (held.current = null)}
          onPointerCancel={() => (held.current = null)}
        >
          <svg viewBox="-158 -158 316 316" aria-hidden="true" style={vars({ '--round': `${round.toFixed(2)}deg`, '--glide': glides ? 'var(--sp-move)' : undefined })}>
            <circle className="sp-circling-coin-path" r="103" />
            <circle className="sp-circling-coin-gone" r="103" pathLength="360" strokeDasharray={`${round.toFixed(1)} 361`} transform="rotate(-90)" opacity={round > 0.5 ? 1 : 0} />
            {coin(0)}
            {/* The way round turns it once, and rolling turns it once more. */}
            <g className="sp-circling-coin-mover">
              <g className="sp-circling-coin-face sp-circling-coin-gold">{coin(-103)}</g>
            </g>
          </svg>
        </div>
        <p>
          {caption.split(/(\{round\}|\{turns\})/).map((part) => (part === '{round}' ? <b key={part}>{share}</b> : part === '{turns}' ? <b key={part}>{turns}</b> : part))}
        </p>
      </div>
    </>
  );
}
