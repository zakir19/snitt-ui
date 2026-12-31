import { useEffect, useRef, useState, type RefObject } from 'react';
import { prefersReducedMotion } from '@snitt-ui/react/lib/motion';

/** Something the hand does: finds a control, goes there and presses it. */
export interface Move {
  /** A selector inside the stage. Skipped when nothing is there. */
  press: string;
  /** How long it looks at the result, in milliseconds. */
  rest?: number;
}

const wait = (time: number, signal: AbortSignal): Promise<void> =>
  new Promise((resolve, reject) => {
    const stop = (): void => {
      clearTimeout(timer);
      reject(new DOMException('Stopped', 'AbortError'));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', stop);
      resolve();
    }, time);
    if (signal.aborted) stop();
    else signal.addEventListener('abort', stop, { once: true });
  });

async function play(stage: HTMLElement, hand: HTMLElement, moves: Move[], signal: AbortSignal): Promise<void> {
  let [x, y] = [stage.offsetWidth * 0.62, stage.offsetHeight + 40];
  await wait(900, signal);
  hand.style.visibility = 'visible';
  for (const { press, rest = 1500 } of moves) {
    const target = stage.querySelector<HTMLElement>(press);
    if (!target) continue;
    const [box, frame] = [target.getBoundingClientRect(), stage.getBoundingClientRect()];
    // It does not reach for what nobody can see.
    if (box.bottom > innerHeight - 8 || box.top < 70) continue;
    const [toX, toY] = [box.left - frame.left + box.width * 0.56, box.top - frame.top + box.height * 0.58];
    const distance = Math.hypot(toX - x, toY - y);
    const time = 340 + Math.min(520, distance * 0.7);
    // A hand moves in a slight curve.
    const bend = Math.min(46, distance * 0.12);
    hand.animate(
      { translate: [`${x}px ${y}px`, `${(x + toX) / 2 + bend}px ${(y + toY) / 2 - bend}px`, `${toX}px ${toY}px`], easing: ['cubic-bezier(.5,0,.8,.7)', 'cubic-bezier(.2,.4,.2,1)'] },
      { duration: time, fill: 'forwards' },
    );
    [x, y] = [toX, toY];
    await wait(time + 90, signal);
    if (!target.isConnected) continue;
    hand.firstElementChild?.animate({ scale: ['1', '.82', '1'] }, { duration: 260 });
    target.animate({ scale: ['1', '.96', '1'] }, { duration: 240 });
    await wait(80, signal);
    target.click();
    await wait(rest, signal);
  }
  await hand.animate({ translate: [`${x}px ${y}px`, `${x + 60}px ${stage.offsetHeight + 60}px`] }, { duration: 620, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' }).finished;
}

/**
 * Shows what a stage can do, once, with a pointer of its own. It starts when the
 * stage is in view and stops for good the moment somebody uses the stage themself.
 */
export function useHand(stage: RefObject<HTMLElement | null>, hand: RefObject<HTMLElement | null>, moves: Move[]): boolean {
  const [isTheirs, setIsTheirs] = useState(false);
  const plan = useRef(moves);
  useEffect(() => {
    const [box, pointer] = [stage.current, hand.current];
    if (!box || !pointer || isTheirs || prefersReducedMotion() || !matchMedia('(min-width: 1000px) and (hover: hover)').matches) return;
    const stop = new AbortController();
    const take = (event: Event): void => {
      if (!event.isTrusted) return;
      stop.abort();
      setIsTheirs(true);
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        play(box, pointer, plan.current, stop.signal).then(
          () => (pointer.style.visibility = 'hidden'),
          () => (pointer.style.visibility = 'hidden'),
        );
      },
      { threshold: 0.45 },
    );
    observer.observe(box);
    box.addEventListener('pointerdown', take);
    box.addEventListener('keydown', take);
    return () => {
      stop.abort();
      observer.disconnect();
      box.removeEventListener('pointerdown', take);
      box.removeEventListener('keydown', take);
    };
  }, [stage, hand, isTheirs]);
  return isTheirs;
}

export function Hand({ ref }: { ref: RefObject<HTMLDivElement | null> }) {
  return (
    <div ref={ref} aria-hidden="true" className="hm-hand">
      <svg viewBox="0 0 28 32" width="28" height="32">
        <path d="M4 3.2 23.6 14c1.5.8 1.2 3-.4 3.4l-7.4 1.8-3.7 6.8c-.8 1.5-3 1.2-3.4-.5L2 5.2c-.4-1.5.8-2.7 2-2Z" fill="#111216" stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
