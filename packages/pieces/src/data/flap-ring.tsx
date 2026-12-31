'use client';

import { useEffect, useId, useState, type ComponentProps, type ReactNode } from 'react';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

const FACE = 32;
const GAP = 3.5;
/** How long the ring stays prised open before it locks again. */
const OPEN = 620;

const css = `
.sp-flap-ring{display:grid;justify-items:center;gap:8px;width:min(100%,320px);color:var(--sp-ink)}
.sp-flap-ring svg{width:min(100%,290px);height:auto;overflow:visible;direction:ltr}
.sp-flap-ring-seat{transform:rotate(var(--a)) translate(0,calc(var(--r)*-1px)) rotate(calc(var(--a)*-1));transition:transform var(--sp-loose)}
.sp-flap-ring[data-open] .sp-flap-ring-seat{transition:transform var(--sp-move)}
.sp-flap-ring-new{animation:sp-flap-ring-in var(--sp-settle) 140ms both}
.sp-flap-ring-disc{fill:color-mix(in oklab,var(--c) 26%,var(--sp-card));stroke:var(--c);stroke-width:2.5}
.sp-flap-ring-initials{fill:var(--sp-ink);font-size:17px;font-weight:700;text-anchor:middle;dominant-baseline:central}
.sp-flap-ring-shade{fill:light-dark(oklch(.2 .03 260),#000);opacity:.17}
.sp-flap-ring-count{fill:var(--sp-ink);font-size:22px;font-weight:750;text-anchor:middle;dominant-baseline:central;font-variant-numeric:tabular-nums}
.sp-flap-ring-note{margin:0;font-size:14px;color:var(--sp-quiet);text-align:center;min-height:1.5em}
.sp-flap-ring button{min-height:40px;padding:0 18px;border-radius:10px;background:var(--sp-ink);color:var(--sp-paper);font-weight:600;font-size:14px;transition:scale var(--sp-press)}
.sp-flap-ring button:active{scale:.96}
@keyframes sp-flap-ring-in{from{translate:var(--from-x) var(--from-y);scale:.5;opacity:0}30%{opacity:1}}
@media (prefers-reduced-motion:reduce){.sp-flap-ring .sp-flap-ring-seat{transition:none}.sp-flap-ring-new{animation:none}}
@media (forced-colors:active){.sp-flap-ring-disc{fill:Canvas;stroke:CanvasText}}
`;

export interface FlapRingProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** Full names, the team first. The ones after `start` join one by one. */
  people: readonly string[];
  /** How many are in the ring to begin with. */
  start?: number;
  /** What they are together, for the note and screen readers, such as “on repairs”. */
  group?: ReactNode;
}

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .slice(0, 2);

/** Faces in a closed circle, each tucked under the next like the flaps of a carton. A new member makes it prise open and lock again. */
export function FlapRing({ people, start = people.length - 2, group = 'in the team', className, ...props }: FlapRingProps) {
  const [count, setCount] = useState(Math.max(3, Math.min(start, people.length)));
  const [open, setOpen] = useState(false);
  const [joined, setJoined] = useState<string | null>(null);
  const id = useId().replace(/[^\w-]/g, '');

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => setOpen(false), OPEN);
    return () => clearTimeout(timer);
  }, [open, count]);

  const members = people.slice(0, count);
  const next = people[count];
  // Neighbours overlap by about a fifth of a face. Prised open, they stand clear of each other.
  const radius = 27 / Math.sin(Math.PI / count) + (open ? 18 : 0);
  // Every join turns the ring a little, so locking it again is a twist and not only a squeeze.
  const turn = (count - start) * 24 - (open ? 14 : 0);
  const seat = (index: number) => vars({ '--a': `${(index * 360) / count + turn}deg`, '--r': radius.toFixed(1) });
  const newcomer = (name: string) => (name === joined ? 'sp-flap-ring-new' : undefined);
  const outward = (index: number) => {
    const angle = (((index * 360) / count + turn) * Math.PI) / 180;
    return vars({ '--from-x': `${(Math.sin(angle) * 46).toFixed(1)}px`, '--from-y': `${(-Math.cos(angle) * 46).toFixed(1)}px` });
  };

  return (
    <>
      <Style name="flap-ring">{css}</Style>
      <div {...props} className={classes('sp sp-flap-ring', className)} data-open={open || undefined}>
        <svg viewBox="-100 -100 200 200" role="img" aria-label={`${count} people: ${members.join(', ')}`}>
          {members.map((name, index) => {
            const after = (index + 1) % count;
            const other = members[after] ?? name;
            return (
              <g key={name} style={vars({ '--c': `var(--sp-${(index % 8) + 1})` })}>
                {/* Each face is cut away where the next one lies on it, so the last goes under the first as well. */}
                <mask id={`${id}-${index}`} maskUnits="userSpaceOnUse" x="-150" y="-150" width="300" height="300">
                  <rect x="-150" y="-150" width="300" height="300" fill="#fff" />
                  <g key={other} className="sp-flap-ring-seat" style={seat(after)}>
                    <circle className={newcomer(other)} style={outward(after)} r={FACE + GAP} fill="#000" />
                  </g>
                </mask>
                {/* The shadow of the face on top, kept to this face. */}
                <clipPath id={`${id}-${index}-in`}>
                  <circle className={'sp-flap-ring-seat'} style={seat(index)} r={FACE} />
                </clipPath>
                <g mask={`url(#${id}-${index})`}>
                  <g className="sp-flap-ring-seat" style={seat(index)}>
                    <g className={newcomer(name)} style={outward(index)}>
                      <circle className="sp-flap-ring-disc" r={FACE - 1.25} />
                    </g>
                  </g>
                  <g clipPath={`url(#${id}-${index}-in)`}>
                    <g key={other} className="sp-flap-ring-seat" style={seat(after)}>
                      <circle className={classes('sp-flap-ring-shade', newcomer(other))} style={outward(after)} r={FACE + GAP + 3.5} />
                    </g>
                  </g>
                  <g className="sp-flap-ring-seat" style={seat(index)}>
                    <g className={newcomer(name)} style={outward(index)}>
                      <text className="sp-flap-ring-initials">{initials(name)}</text>
                    </g>
                  </g>
                </g>
              </g>
            );
          })}
          <text className="sp-flap-ring-count" aria-hidden="true">
            {count}
          </text>
        </svg>
        <p className="sp-flap-ring-note" role="status">
          {joined ? `${joined} joined. ` : ''}
          {count} {group}
        </p>
        <button
          type="button"
          onClick={() => {
            if (next) {
              setCount(count + 1);
              setJoined(next);
              setOpen(true);
            } else {
              setCount(start);
              setJoined(null);
            }
          }}
        >
          {next ? `Add ${next}` : 'Start over'}
        </button>
      </div>
    </>
  );
}
