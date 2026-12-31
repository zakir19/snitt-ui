import type { ComponentProps, ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';
import { vars } from '../kit/split.tsx';

const W = 320;
const H = 138;
/** How tall each flower grows. One flower for each entry, spread along the edge. */
const STEMS = [72, 50, 86, 58, 90, 64];
/** Where they look when nothing has happened: up at the sun. */
const SUN = -58;

const css = `
.sp-heads-turn{width:min(100%,360px)}
.sp-heads-turn-cards{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}
.sp-heads-turn-card{position:relative;padding:12px 10px;border-radius:12px;background:var(--sp-card);border:2px solid transparent;transition:border-color 200ms,scale var(--sp-loose)}
.sp-heads-turn-card[data-won]{border-color:var(--sp-tone);scale:1.04;transition-delay:.1s}
.sp-heads-turn svg.sp-heads-turn-bed{display:block;width:100%;overflow:visible;border-block-end:3px solid var(--sp-line)}
.sp-heads-turn-stem,.sp-heads-turn-gaze,.sp-heads-turn-face{transition:rotate var(--sp-loose) var(--wait),translate var(--sp-loose) var(--wait),scale var(--sp-loose) var(--wait)}
.sp-heads-turn-face{scale:1 .9}
.sp-heads-turn[data-turned] .sp-heads-turn-face{scale:1 .54}
@media (prefers-reduced-motion:reduce){.sp-heads-turn-card,.sp-heads-turn-card[data-won]{scale:1;transition:border-color 200ms}.sp-heads-turn-stem,.sp-heads-turn-gaze,.sp-heads-turn-face{transition:none}}
@media (forced-colors:active){.sp-heads-turn-card[data-won]{border-color:Highlight}}
`;

const PETALS = Array.from({ length: 13 }, (_, i) => (i * 360) / 13);

export interface HeadsTurnProps extends ComponentProps<'div'> {
  /** The cards of the dashboard, in one row. */
  cards: readonly ReactNode[];
  /** Which card reached its goal, counted from 0. Leave out while none has. */
  reached?: number;
}

/** When a card reaches its goal, every flower along the edge swings round to face it, the nearest one first. */
export function HeadsTurn({ cards, reached, className, ...props }: HeadsTurnProps) {
  const turned = reached !== undefined;
  const target = { x: ((reached ?? 0) + 0.5) * (W / cards.length), y: -30 };
  const places = STEMS.map((_, i) => ((i + 0.5) * W) / STEMS.length);
  const order = places.map((x) => Math.abs(x - target.x)).map((d, _, all) => all.filter((other) => other < d).length);

  return (
    <>
      <Style name="heads-turn">{css}</Style>
      <div {...props} className={classes('sp sp-heads-turn', className)} data-turned={turned || undefined}>
        <div className="sp-heads-turn-cards" style={vars({ '--n': cards.length })}>
          {cards.map((card, i) => (
            <div key={i} className="sp-heads-turn-card" data-won={reached === i || undefined}>
              {card}
            </div>
          ))}
        </div>
        <svg className="sp-heads-turn-bed" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {STEMS.map((tall, i) => {
            const x = places[i]!;
            const top = H - tall;
            const gaze = turned ? (Math.atan2(target.y - top, target.x - x) * 180) / Math.PI : SUN;
            const lean = turned ? Math.max(-24, Math.min(24, (target.x - x) * 0.2)) : 4;
            const reach = turned ? 8 : 2;
            const wait = vars({ '--wait': `${turned ? (order[i] ?? 0) * 90 : i * 30}ms` });
            return (
              <g key={i} transform={`translate(${x} ${H})`} style={wait}>
                <g className="sp-heads-turn-stem" style={{ rotate: `${lean}deg` }}>
                  <path d={`M0 0Q${i % 2 ? 5 : -5} ${-tall / 2} 0 ${-tall}`} fill="none" stroke="var(--sp-4)" strokeWidth="3.5" strokeLinecap="round" />
                  <path d={i % 2 ? `M2 ${-tall * 0.34}q16 -2 17 -15q-15 -1 -17 15z` : `M-2 ${-tall * 0.4}q-16 -2 -17 -15q15 -1 17 15z`} fill="var(--sp-4)" />
                  <g transform={`translate(0 ${-tall})`}>
                    <g className="sp-heads-turn-gaze" style={{ translate: `${(Math.cos((gaze * Math.PI) / 180) * reach).toFixed(1)}px ${(Math.sin((gaze * Math.PI) / 180) * reach).toFixed(1)}px`, rotate: `${(gaze + 90).toFixed(1)}deg` }}>
                      <g className="sp-heads-turn-face">
                        {/* The green back of the head, which shows once it turns away from you. */}
                        <ellipse cy="7" rx="13" ry="12" fill="var(--sp-4)" />
                        {PETALS.map((turn) => (
                          <ellipse key={turn} cy="-15" rx="5.4" ry="10.5" transform={`rotate(${turn})`} fill="var(--sp-2)" stroke="var(--sp-card)" strokeWidth=".8" />
                        ))}
                        <circle cy="-5" r="11.5" fill="color-mix(in oklab,var(--sp-8) 40%,#2a1a10)" />
                        <circle cy="-6.5" r="6" fill="none" stroke="var(--sp-2)" strokeWidth="1.6" strokeDasharray="1.4 2.6" />
                      </g>
                    </g>
                  </g>
                </g>
              </g>
            );
          })}
        </svg>
      </div>
    </>
  );
}
