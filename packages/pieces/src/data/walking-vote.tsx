'use client';

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { animate } from '../kit/spring.ts';
import { vars } from '../kit/split.tsx';
import { Style, classes } from '../kit/style.tsx';

// lint-ok: physical - places on a floor plan, the same in every language
const css = `
.sp-walking-vote{display:grid;gap:8px;width:min(100%,340px);color:var(--sp-ink);font-variant-numeric:tabular-nums}
.sp-walking-vote-ask{font-size:16px;font-weight:700;text-align:center;line-height:1.35}
.sp-walking-vote-room{container-type:inline-size;position:relative;direction:ltr;aspect-ratio:100/114;border-radius:16px;overflow:hidden;background:repeating-linear-gradient(transparent 0 8.200%,var(--sp-line) 8.200% 8.600%) var(--sp-card)}
.sp-walking-vote-rug,.sp-walking-vote-person,.sp-walking-vote-sign{position:absolute;left:0;top:0;translate:calc(var(--x)*1cqw) calc(var(--y)*1cqw)}
.sp-walking-vote-rug{width:40cqw;height:35cqw;margin:-17.5cqw -20cqw;border-radius:50%;background:var(--sp-soft);border:1.5px solid var(--sp-edge);transition:background-color 300ms,border-color 300ms}
.sp-walking-vote-rug[data-mine]{background:var(--sp-tone-soft);border-color:var(--sp-tone)}
.sp-walking-vote-sign{display:flex;align-items:center;justify-content:center;gap:8px;width:40cqw;min-height:36px;margin:-18px -20cqw;border-radius:9px;background:var(--sp-card);border:1.5px solid var(--sp-ink);font-size:14px;font-weight:600;line-height:1.2;transition:scale var(--sp-press),background-color 200ms,color 200ms}
.sp-walking-vote-sign:active{scale:.96}
.sp-walking-vote-sign[aria-pressed=true]{background:var(--sp-ink);color:var(--sp-paper)}
.sp-walking-vote-sign b{display:inline-block;min-width:1.4em;font-size:17px}
.sp-walking-vote-person{width:0;height:0;pointer-events:none}
.sp-walking-vote-person::before{content:'';position:absolute;left:-8px;top:3px;width:16px;height:7px;border-radius:50%;background:light-dark(oklch(.3 .04 260/.2),oklch(0 0 0/.6))}
.sp-walking-vote-body{position:absolute;left:-8px;top:-12px;width:16px;height:18px;scale:1.2}
.sp-walking-vote-body::before{content:'';position:absolute;left:0;bottom:0;width:16px;height:11px;border-radius:8px 8px 5px 5px;background:var(--sp-quiet)}
.sp-walking-vote-body::after{content:'';position:absolute;left:3.5px;top:-1px;width:9px;height:9px;border-radius:50%;background:var(--sp-quiet);border:1.5px solid var(--sp-card);box-sizing:content-box;margin:-1.5px}
.sp-walking-vote-person[data-you]{z-index:2}
.sp-walking-vote-person[data-you] .sp-walking-vote-body::before,.sp-walking-vote-person[data-you] .sp-walking-vote-body::after{background:var(--sp-tone)}
.sp-walking-vote-tag{position:absolute;left:-19px;top:-34px;width:38px;border-radius:6px;background:var(--sp-tone);color:var(--sp-on-tone);font-size:12px;font-weight:700;line-height:18px;text-align:center}
@media (prefers-reduced-motion:reduce){.sp-walking-vote-rug,.sp-walking-vote-sign{transition:none}}
@media (forced-colors:active){.sp-walking-vote-body::before,.sp-walking-vote-body::after{background:CanvasText}.sp-walking-vote-person[data-you] .sp-walking-vote-body::before,.sp-walking-vote-person[data-you] .sp-walking-vote-body::after{background:Highlight}}
`;

export interface WalkingVoteProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** What is being asked. */
  question: ReactNode;
  /** Two or three answers and how many already stand with each, up to about a dozen. */
  options: readonly { label: string; votes: number }[];
  /** People who have not chosen. You are one more. */
  undecided?: number;
  /** Called with the chosen answer, or `null` when you step back. */
  onVote?: (label: string | null) => void;
}

/** Where the answers stand in the room, their signs, and the middle where nobody has chosen. In hundredths of the width. */
const PLACES = [
  { x: 24, y: 35, sign: 9 },
  { x: 76, y: 35, sign: 9 },
  { x: 50, y: 85, sign: 107 },
] as const;
const MIDDLE = { x: 50, y: 59 };

/** Seat `index` in a crowd: a sunflower, so it packs round without rows. */
const seat = (centre: { x: number; y: number }, index: number) => {
  const radius = 6.3 * Math.sqrt(index + (index ? 0.3 : 0));
  return { x: centre.x + Math.cos(index * 2.4) * radius, y: centre.y + Math.sin(index * 2.4) * radius * 0.85 };
};

/** Everybody's place. You take the middle of the crowd you join, so it has to make room. */
function stand(options: WalkingVoteProps['options'], undecided: number, mine: number | null) {
  const people = options.flatMap((option, answer) =>
    Array.from({ length: option.votes }, (_, index) => ({ id: `${answer}-${index}`, ...seat(PLACES[answer] ?? MIDDLE, index + (mine === answer ? 1 : 0)) })),
  );
  for (let index = 0; index < undecided; index += 1) people.push({ id: `u-${index}`, ...seat(MIDDLE, index + (mine === null ? 1 : 0)) });
  people.push({ id: 'you', ...seat(mine === null ? MIDDLE : (PLACES[mine] ?? MIDDLE), 0) });
  return people;
}

/** A vote held by walking. Your dot crosses the room to an answer, the people there shuffle to make space, and the count follows. */
export function WalkingVote({ question, options, undecided = 3, onVote, className, ...props }: WalkingVoteProps) {
  const [mine, setMine] = useState<number | null>(null);
  const [counted, setCounted] = useState<number | null>(null);
  const room = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const answers = options.slice(0, PLACES.length);
  const people = stand(answers, undecided, mine);
  useEffect(() => () => clearTimeout(timer.current), []);

  const walk = (next: number | null): void => {
    const unit = (room.current?.offsetWidth ?? 320) / 100;
    const after = stand(answers, undecided, next);
    let arrival = 0;
    for (const person of after) {
      const element = room.current?.querySelector<HTMLElement>(`[data-id="${person.id}"]`);
      if (!element) continue;
      // Where it is right now, which may be halfway there.
      const from = getComputedStyle(element).translate.split(' ').map(Number.parseFloat);
      const [x = 0, y = 0] = from;
      const far = Math.hypot(person.x * unit - x, person.y * unit - y);
      if (far < 1) continue;
      const you = person.id === 'you';
      const duration = 260 + far * (you ? 8 : 12);
      // Those you walk up to step aside as you get near.
      const delay = you ? 0 : 200 + far * 6;
      if (you) arrival = duration;
      animate(element, { translate: [`${x}px ${y}px`, `${person.x * unit}px ${person.y * unit}px`] }, { duration, delay, easing: 'cubic-bezier(.4,0,.5,1)', fill: 'backwards' });
      const steps = Math.max(1, Math.round(far / 16));
      animate(element.firstElementChild, { translate: ['0 0', '0 -6px', '0 0'], rotate: ['0deg', '-9deg', '0deg'] }, { duration: duration / steps, iterations: steps, delay });
    }
    setMine(next);
    clearTimeout(timer.current);
    setCounted(null);
    // The count moves when you get there, not when you set off.
    timer.current = setTimeout(() => setCounted(next), arrival * 0.85);
    onVote?.(next === null ? null : (answers[next]?.label ?? null));
  };

  return (
    <>
      <Style name="walking-vote">{css}</Style>
      <div {...props} className={classes('sp sp-walking-vote', className)}>
        <p className="sp-walking-vote-ask">{question}</p>
        <div ref={room} className="sp-walking-vote-room">
          {answers.map((option, index) => {
            const place = PLACES[index] ?? MIDDLE;
            return <span key={option.label} className="sp-walking-vote-rug" data-mine={mine === index || undefined} style={vars({ '--x': place.x, '--y': place.y })} />;
          })}
          {people.map((person) => (
            <span key={person.id} data-id={person.id} className="sp-walking-vote-person" data-you={person.id === 'you' || undefined} aria-hidden="true" style={vars({ '--x': person.x.toFixed(2), '--y': person.y.toFixed(2) })}>
              <span className="sp-walking-vote-body">{person.id === 'you' && <span className="sp-walking-vote-tag">You</span>}</span>
            </span>
          ))}
          {answers.map((option, index) => (
            <button
              key={option.label}
              type="button"
              className="sp-walking-vote-sign"
              aria-pressed={mine === index}
              style={vars({ '--x': PLACES[index]?.x, '--y': PLACES[index]?.sign })}
              onClick={() => walk(mine === index ? null : index)}
            >
              {option.label} <b>{option.votes + (counted === index ? 1 : 0)}</b>
            </button>
          ))}
        </div>
        <span className="sp-sr" role="status">
          {counted === null ? '' : `You stand with ${answers[counted]?.label}, ${(answers[counted]?.votes ?? 0) + 1} votes.`}
        </span>
      </div>
    </>
  );
}
