'use client';

import { useState, type ComponentProps, type ReactNode } from 'react';
import { Style, classes } from '../kit/style.tsx';

const css = `
.sp-optician-choice{display:grid;gap:14px;justify-items:center;width:min(100%,320px);padding:16px 8px;border-radius:14px;background:var(--sp-card);color:var(--sp-ink);text-align:center}
.sp-optician-choice-ask{margin:0;font-size:15px;font-weight:600;line-height:1.35}
.sp-optician-choice-trial{position:relative;display:grid;grid-template-columns:1fr 1fr;width:100%;aspect-ratio:2/1.05}
.sp-optician-choice-eye{position:relative;display:grid;place-items:center;transition:translate var(--sp-settle)}
.sp-optician-choice-glass{position:absolute;width:82%;aspect-ratio:1;border-radius:50%;overflow:hidden;background:var(--sp-soft);filter:blur(3.5px) saturate(.6);scale:.88;transition:filter 220ms,scale var(--sp-pop)}
.sp-optician-choice-glass>*{width:100%;height:100%}
.sp-optician-choice-eye[data-seen] .sp-optician-choice-glass{filter:none;scale:1}
.sp-optician-choice-eye[data-new] .sp-optician-choice-glass{transform-origin:50% -20%;animation:sp-optician-choice-swing var(--sp-loose) 120ms both}
.sp-optician-choice-fall{position:absolute;width:41%;aspect-ratio:1;top:calc(50% - 20.5%*1.9);border-radius:50%;overflow:hidden;pointer-events:none;animation:sp-optician-choice-drop 520ms cubic-bezier(.5,-.3,.9,.6) both}
.sp-optician-choice-fall>*{width:100%;height:100%}
.sp-optician-choice-lens{position:absolute;inset-block:0;left:0;display:grid;place-items:center;width:50%;pointer-events:none;transition:translate var(--sp-pop)}
.sp-optician-choice-ring{position:relative;width:88%;aspect-ratio:1;border-radius:50%;border:6px solid var(--sp-ink);box-shadow:0 0 0 2px var(--sp-card),0 0 0 3.5px var(--sp-ink),0 6px 14px rgb(0 0 0/.35),inset 0 2px 8px rgb(0 0 0/.3)}
.sp-optician-choice-ring::before{content:'';position:absolute;inset:6%;border-radius:50%;background:linear-gradient(135deg,rgb(255 255 255/.55),transparent 32%,transparent 70%,rgb(255 255 255/.25))}
.sp-optician-choice-ring::after{content:'';position:absolute;left:50%;bottom:-19px;width:16px;height:16px;margin-left:-8px;border-radius:3px 3px 8px 8px;background:var(--sp-ink)} /* lint-ok: physical - the handle hangs under the middle of the lens */
.sp-optician-choice-picks{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:100%;margin-top:6px}
.sp-optician-choice-pick{min-height:44px;border-radius:10px;border:1.5px solid var(--sp-edge);font-weight:600;font-size:14px;transition:scale var(--sp-press),background-color 140ms,border-color 140ms}
.sp-optician-choice-pick:is(:hover,:focus-visible){background:var(--sp-ink);border-color:var(--sp-ink);color:var(--sp-card)}
.sp-optician-choice-pick:active{scale:.95}
.sp-optician-choice-dots{display:flex;gap:6px}
.sp-optician-choice-dots i{width:8px;height:8px;border-radius:50%;background:var(--sp-line);transition:background-color 200ms}
.sp-optician-choice-dots i[data-done]{background:var(--sp-ink)}
.sp-optician-choice-again{grid-column:1/-1}
.sp-optician-choice[data-done] .sp-optician-choice-fall{animation-duration:360ms}
@keyframes sp-optician-choice-swing{from{rotate:-105deg;opacity:0}20%{opacity:1}}
@keyframes sp-optician-choice-drop{to{translate:0 90%;rotate:55deg;opacity:0}}
@media (prefers-reduced-motion:reduce){.sp-optician-choice-eye,.sp-optician-choice-glass,.sp-optician-choice-lens,.sp-optician-choice-pick{transition:none}.sp-optician-choice-eye[data-new] .sp-optician-choice-glass{animation:none}.sp-optician-choice-fall{display:none}}
@media (forced-colors:active){.sp-optician-choice-ring{border-color:Highlight}.sp-optician-choice-dots i[data-done]{background:CanvasText}}
`;

export interface OpticianChoiceProps extends Omit<ComponentProps<'div'>, 'children' | 'onSelect'> {
  /** The candidates, at least two. Each picture should fill a square. */
  choices: readonly { name: string; picture: ReactNode }[];
  /** What is being decided. */
  question: string;
  /** The words on the two answers. */
  labels?: readonly [one: string, two: string];
  /** Said when one is left. `{name}` is its name. */
  verdict?: string;
  /** Called with the one that is left. */
  onSelect?: (index: number) => void;
}

/** Picks the best of several pictures the way an eye test does: one or two, and the loser makes way for a new one. */
export function OpticianChoice({ choices, question, labels = ['Better one', 'Better two'], verdict = '{name} it is.', onSelect, className, ...props }: OpticianChoiceProps) {
  const [slots, setSlots] = useState<readonly [number, number]>([0, 1]);
  const [round, setRound] = useState(0);
  const [seen, setSeen] = useState<0 | 1>(0);
  const [left, setLeft] = useState<{ choice: number; side: number } | null>(null);
  const [winner, setWinner] = useState<0 | 1 | null>(null);
  const rounds = choices.length - 1;

  const choose = (side: 0 | 1): void => {
    const other = side === 0 ? 1 : 0;
    const challenger = round + 2;
    setSeen(side);
    setLeft({ choice: slots[other], side: other });
    setRound(round + 1);
    if (challenger < choices.length) setSlots(other === 0 ? [challenger, slots[1]] : [slots[0], challenger]);
    else {
      setWinner(side);
      onSelect?.(slots[side]);
    }
  };
  const restart = (): void => {
    setSlots([0, 1]);
    setRound(0);
    setSeen(0);
    setLeft(null);
    setWinner(null);
  };
  // The winner walks to the middle, and the lens goes with it.
  const shift = (side: number): string => (winner === null ? '0' : side === 0 ? '50%' : '-50%');
  // Only after the loser is out of the way. Written on the two that walk: a delay from a class higher up arrives too late.
  const wait = winner === null ? undefined : '300ms';

  return (
    <>
      <Style name="optician-choice">{css}</Style>
      <div {...props} className={classes('sp sp-optician-choice', className)} data-done={winner !== null || undefined}>
        <p className="sp-optician-choice-ask" role="status">
          {winner === null ? question : verdict.replace('{name}', choices[slots[winner]]?.name ?? '')}
        </p>
        <div className="sp-optician-choice-trial" dir="ltr">
          {([0, 1] as const).map((side) =>
            winner !== null && side !== winner ? (
              <span key={side} />
            ) : (
              <div key={`${side}-${slots[side]}`} className="sp-optician-choice-eye" style={{ translate: shift(side), transitionDelay: wait, gridColumn: side + 1, gridRow: 1 }} data-seen={seen === side || undefined} data-new={(round > 0 && slots[side] > 1 && winner === null) || undefined} onPointerEnter={() => setSeen(side)} onClick={() => setSeen(side)}>
                <span className="sp-optician-choice-glass" role="img" aria-label={choices[slots[side]]?.name}>
                  {choices[slots[side]]?.picture}
                </span>
              </div>
            ),
          )}
          {left && (
            <span key={round} className="sp-optician-choice-fall" style={{ left: left.side === 0 ? '4.5%' : '54.5%' }} aria-hidden="true" inert>
              {choices[left.choice]?.picture}
            </span>
          )}
          <span className="sp-optician-choice-lens" style={{ translate: winner === null ? `${seen * 100}% 0` : '50% 0', transitionDelay: wait }} aria-hidden="true">
            <span className="sp-optician-choice-ring" />
          </span>
        </div>
        <div className="sp-optician-choice-picks">
          {winner === null ? (
            labels.map((label, side) => (
              <button key={label} type="button" className="sp-optician-choice-pick" onPointerEnter={() => setSeen(side as 0 | 1)} onFocus={() => setSeen(side as 0 | 1)} onClick={() => choose(side as 0 | 1)}>
                {label}
              </button>
            ))
          ) : (
            <button type="button" className="sp-optician-choice-pick sp-optician-choice-again" onClick={restart} autoFocus>
              Test again
            </button>
          )}
        </div>
        <span className="sp-optician-choice-dots" aria-hidden="true">
          {Array.from({ length: rounds }, (_, index) => (
            <i key={index} data-done={index < round || undefined} />
          ))}
        </span>
      </div>
    </>
  );
}
