'use client';

import { CheckIcon, Clock3Icon, Undo2Icon, XIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { project, rubberBand, VelocityTracker } from '../../lib/gesture.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { glideFrom, motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { Button } from '../button/button.tsx';
import { HoldButton } from '../hold-button/hold-button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { StatusIcon } from '../status-icon/status-icon.tsx';

const defaultLabels = defineLabels({
  approve: 'Approve',
  deny: 'Deny',
  later: 'Later',
  hold: 'Hold to approve',
  undo: 'Take back the last answer',
  left: { one: 'left', other: 'left' },
  approved: 'Approved: {name}',
  denied: 'Denied: {name}',
  put: 'Put at the back: {name}',
  back: 'Taken back: {name}',
  next: 'Next: {name}',
  done: 'All decided',
  approvedCount: { one: '{count} approved', other: '{count} approved' },
  deniedCount: { one: '{count} denied', other: '{count} denied' },
});

export type DecisionDeckLabels = typeof defaultLabels;
export type Verdict = 'approve' | 'deny';

export interface DecisionItem {
  /** Tells the questions apart. It is what `onDecide` gives back. */
  id: string;
  /** What will happen when it is approved: “Refund 1 295 kr to Maja Lindqvist”. */
  title: string;
  /** Which agent asks. */
  from?: ReactNode;
  /** Everything someone has to know to decide. */
  content?: ReactNode;
  /**
   * It cannot be undone. Then it cannot be approved with a throw or a key: the
   * button has to be held.
   */
  careful?: boolean;
}

export interface DecisionDeckProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The questions, most urgent first. New ones go to the back of the deck. */
  items: readonly DecisionItem[];
  /** The answers by id, when you keep them. */
  decisions?: Readonly<Record<string, Verdict>>;
  /** The answers at first. */
  defaultDecisions?: Readonly<Record<string, Verdict>>;
  /** Called with all answers whenever one is given or taken back. */
  onDecisionsChange?: (decisions: Readonly<Record<string, Verdict>>) => void;
  /** Called with each answer. It is `null` when someone takes theirs back. */
  onDecide?: (id: string, verdict: Verdict | null) => void;
  /** What is shown when nothing is left, instead of the count. */
  children?: ReactNode;
  /** Replaces the built-in texts. */
  labels?: Partial<DecisionDeckLabels>;
}

const NONE: Readonly<Record<string, Verdict>> = {};
/** How far a finger goes sideways before the card comes along. */
const SLOP = 6;
/** Let go beyond this and it is an answer. */
const REACH = 96;
/** What has its own use for a press or an arrow key. */
const OWN = 'a, button, input, select, textarea, label, summary, [contenteditable="true"], [role="slider"], [role="radio"], [role="tab"]';

/** A copy of the card at the place where it lies without its pull, for looking at only. */
function copyOf(element: HTMLElement, box: HTMLElement): HTMLElement {
  const from = box.getBoundingClientRect();
  const now = element.getBoundingClientRect();
  const lies = Number.parseFloat(element.style.translate) || 0;
  const ghost = element.cloneNode(true) as HTMLElement;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('data-ghost', '');
  ghost.inert = true;
  for (const node of [ghost, ...ghost.querySelectorAll('[id]')]) node.removeAttribute('id');
  Object.assign(ghost.style, {
    position: 'absolute',
    // Measured from its middle, which is where it turns around.
    left: `${now.left + now.width / 2 - element.offsetWidth / 2 - lies - from.left}px`,
    top: `${now.top + now.height / 2 - element.offsetHeight / 2 - from.top}px`,
    width: `${element.offsetWidth}px`,
    height: `${element.offsetHeight}px`,
    pointerEvents: 'none',
  });
  box.append(ghost);
  return ghost;
}

/** Questions from agents, one at a time. Throw the card to a side, press a key or use the buttons. */
function DecisionDeck({
  items,
  decisions: controlled,
  defaultDecisions = NONE,
  onDecisionsChange,
  onDecide,
  children,
  labels: own,
  className,
  ref,
  ...props
}: DecisionDeckProps) {
  const labels = useLabels('decision-deck', defaultLabels, own);
  const locale = useLocale();
  const id = useId();
  const [decisions, setDecisions] = useControllableState({ value: controlled, defaultValue: defaultDecisions, onChange: onDecisionsChange });
  // The order questions came in, and the one someone made by putting them off. A new one never pushes itself on top.
  const [order, setOrder] = useState<readonly string[]>(() => items.map((item) => item.id));
  const fresh = items.filter((item) => !order.includes(item.id));
  if (fresh.length) setOrder([...order, ...fresh.map((item) => item.id)]);
  const [history, setHistory] = useState<readonly string[]>([]);
  const [lean, setLean] = useState<Verdict | null>(null);

  const root = useRef<HTMLDivElement>(null);
  const both = useMemo(() => mergeRefs(root, ref), [ref]);
  const card = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moving: boolean; speed: VelocityTracker } | null>(null);
  /** Where the next card on top comes from: from under the last one, or back from a side. */
  const arrives = useRef<Verdict | 'under' | null>(null);
  const hadFocus = useRef(false);
  /** The buttons must not move away from under someone who answers quickly, so the deck does not get lower. */
  const tallest = useRef(0);

  const byId = new Map(items.map((item) => [item.id, item]));
  const ranked = order.filter((item) => byId.has(item));
  const queue = ranked.filter((item) => !decisions[item]);
  const top = queue[0] === undefined ? undefined : byId.get(queue[0]);
  const topId = top?.id;
  const last = history.findLast((item) => decisions[item]);
  const count = (verdict: Verdict): number => items.filter((item) => decisions[item.id] === verdict).length;

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  /** 1 when approving is to the right, as in English. */
  const sign = (): number => (root.current && getComputedStyle(root.current).direction === 'rtl' ? -1 : 1);

  useLayoutEffect(() => {
    const from = arrives.current;
    arrives.current = null;
    const element = card.current;
    if (!element) return;
    if (topId) {
      tallest.current = Math.max(tallest.current, element.offsetHeight);
      element.style.minHeight = `${tallest.current}px`;
    }
    if (!from) return;
    if (from === 'under') motion(element, { translate: ['0 10px', '0 0'], scale: ['0.955', '1'] }, { spring: 'settle' });
    else {
      const side = (from === 'approve' ? 1 : -1) * sign();
      glideFrom(element, { x: side * element.offsetWidth * 0.8 }, { spring: 'move' });
      motion(element, { rotate: [`${side * 8}deg`, '0deg'] }, { spring: 'move' });
      motion(element, { opacity: [0, 1] }, { duration: 120 });
    }
    // The button that had focus may be another one now.
    if (hadFocus.current && (document.activeElement === document.body || !root.current?.contains(document.activeElement))) element.focus({ preventScroll: true });
  }, [topId]);

  /** Leaves a copy of the card that flies on, so the next one is there at once. */
  const send = (x: number, y: number, speed = 0): void => {
    const element = card.current;
    const box = stack.current;
    if (!element || !box) return;
    const lies = Number.parseFloat(element.style.translate) || 0;
    const ghost = copyOf(element, box);
    ghost.style.zIndex = '3';
    const turn = Number.parseFloat(element.style.rotate) || 0;
    const way = x - lies;
    motion(ghost, { translate: [`${lies}px 0`, `${x}px ${y}px`] }, { spring: { bounce: 0, duration: 300 }, fill: 'forwards' });
    motion(ghost, { rotate: [`${turn}deg`, `${Math.sign(x) * 10}deg`] }, { spring: { bounce: 0, duration: 300 }, fill: 'forwards' });
    // The faster it was thrown, the sooner it is out of sight.
    const fade = motion(ghost, { opacity: [1, 0] }, { duration: Math.max(90, 200 - Math.abs(speed / (way || 1)) * 10), delay: 40, fill: 'both' });
    const finish = (): void => ghost.remove();
    if (fade) fade.finished.then(finish, finish);
    else finish();
  };

  /** Keeps the look of the card on top while another one lands on it. */
  const cover = (): void => {
    const element = card.current;
    const box = stack.current;
    if (!element || !box) return;
    const ghost = copyOf(element, box);
    ghost.style.zIndex = '-1';
    const wait = motion(ghost, { opacity: [1, 0] }, { duration: 60, delay: 240, fill: 'both' });
    const finish = (): void => ghost.remove();
    if (wait) wait.finished.then(finish, finish);
    else finish();
  };

  const say = (text: DecisionDeckLabels['approved'], name: string, upcoming?: string): void => {
    const words = fillLabel(locale, text, { name });
    announce(`${words}. ${upcoming ? fillLabel(locale, labels.next, { name: byId.get(upcoming)?.title ?? '' }) : String(labels.done)}`);
  };

  const decide = (verdict: Verdict, speed = 0): void => {
    if (!top) return;
    hadFocus.current = root.current?.contains(document.activeElement) ?? false;
    send((verdict === 'approve' ? 1 : -1) * sign() * (root.current?.offsetWidth ?? 300) * 0.8, 0, speed);
    arrives.current = 'under';
    setDecisions({ ...decisions, [top.id]: verdict });
    setHistory([...history.filter((item) => item !== top.id), top.id]);
    setLean(null);
    onDecide?.(top.id, verdict);
    say(verdict === 'approve' ? labels.approved : labels.denied, top.title, queue[1]);
  };

  const later = (): void => {
    if (!top || queue.length < 2) return;
    hadFocus.current = root.current?.contains(document.activeElement) ?? false;
    send(0, 56);
    arrives.current = 'under';
    setOrder([...ranked.filter((item) => item !== top.id), top.id]);
    say(labels.put, top.title, queue[1]);
  };

  const takeBack = (): void => {
    const item = last === undefined ? undefined : byId.get(last);
    if (!item) return;
    hadFocus.current = root.current?.contains(document.activeElement) ?? false;
    cover();
    arrives.current = decisions[item.id] ?? null;
    const { [item.id]: _, ...rest } = decisions;
    setDecisions(rest);
    setHistory(history.filter((other) => other !== item.id));
    setOrder([item.id, ...ranked.filter((other) => other !== item.id)]);
    onDecide?.(item.id, null);
    announce(fillLabel(locale, labels.back, { name: item.title }));
  };

  const onKey = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey || isComposing(event)) return;
    const inCard = card.current?.contains(event.target as Node) && (event.target as Element).closest(OWN);
    if (inCard) return;
    const towards = event.key === 'ArrowRight' ? sign() : event.key === 'ArrowLeft' ? -sign() : 0;
    if (towards) {
      event.preventDefault();
      if (towards < 0) decide('deny');
      else if (!top?.careful) decide('approve');
      else announce(String(labels.hold));
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      later();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      takeBack();
    }
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>): void => {
    if (event.button !== 0 || !event.isPrimary) return;
    const control = (event.target as Element).closest(OWN);
    if (control && event.currentTarget.contains(control)) return;
    drag.current = { x: event.clientX, y: event.clientY, moving: false, speed: new VelocityTracker() };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>): void => {
    const state = drag.current;
    const element = card.current;
    if (!state || !element) return;
    const across = event.clientX - state.x;
    if (!state.moving) {
      if (Math.abs(across) < SLOP) return;
      // Going up or down is reading, not deciding.
      if (Math.abs(event.clientY - state.y) > Math.abs(across)) {
        drag.current = null;
        return;
      }
      state.moving = true;
      element.setPointerCapture(event.pointerId);
      for (const animation of element.getAnimations()) animation.cancel();
    }
    state.speed.add(event.clientX);
    const approving = across * sign() > 0;
    // One that has to be held gives way a little and no more.
    const x = approving && top?.careful ? rubberBand(across, 0, 0, 40) : across;
    element.style.translate = `${x}px`;
    element.style.rotate = `${x * 0.035}deg`;
    setLean(Math.abs(x) >= REACH ? (approving ? 'approve' : 'deny') : null);
  };

  const onRelease = (): void => {
    const state = drag.current;
    const element = card.current;
    drag.current = null;
    if (!state?.moving || !element) return;
    const x = Number.parseFloat(element.style.translate) || 0;
    const speed = state.speed.read();
    const lands = project(x, speed, 0.99);
    // A flick back is a change of mind.
    const thrown = Math.abs(lands) >= REACH && Math.sign(lands) === Math.sign(x);
    const verdict: Verdict = x * sign() > 0 ? 'approve' : 'deny';
    if (thrown && !(verdict === 'approve' && top?.careful)) return decide(verdict, speed);
    const turn = Number.parseFloat(element.style.rotate) || 0;
    element.style.translate = '';
    element.style.rotate = '';
    glideFrom(element, { x }, { spring: 'loose', velocity: [speed, 0] });
    motion(element, { rotate: [`${turn}deg`, '0deg'] }, { spring: 'loose' });
    setLean(null);
  };

  const face = 'rounded-xl border border-transparent bg-card text-card-foreground';

  return (
    <div
      ref={both}
      role="group"
      data-slot="decision-deck"
      data-lean={lean ?? undefined}
      // On the way in, because a button that is off for the moment keeps its keys to itself.
      onKeyDownCapture={onKey}
      className={cn('relative isolate grid w-full min-w-0 gap-3 text-sm', className)}
      {...props}
    >
      <div data-slot="decision-deck-status" className="flex h-8 items-center gap-1 text-muted-foreground">
        <NumberTicker value={queue.length} className="font-medium text-foreground" />
        {fillLabel(locale, labels.left, { count: queue.length })}
        <Button variant="ghost" size="icon-sm" className="ms-auto" aria-label={String(labels.undo)} disabled={!last} focusableWhenDisabled onClick={takeBack}>
          <Undo2Icon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
      </div>

      <div
        ref={stack}
        // On a phone the card leaves the screen, and must not make the page wider.
        className={cn('relative transition-[padding] duration-200 motion-reduce:transition-none max-sm:overflow-x-clip', queue.length > 2 ? 'pb-4' : queue.length > 1 ? 'pb-2' : 'pb-0')}
      >
        {/* The next two only show their lower edge, and move up when it is their turn. */}
        {queue.slice(1, 3).map((item, index) => (
          <span
            key={item}
            aria-hidden="true"
            className={cn(
              face,
              'absolute inset-x-0 top-0 origin-bottom [transition:translate_var(--spring-settle),scale_var(--spring-settle),opacity_150ms_ease,bottom_var(--spring-settle)] motion-reduce:transition-none starting:translate-y-2 starting:opacity-0',
              index ? '-z-2 bottom-0 scale-x-91 bg-secondary' : '-z-1 bottom-2 scale-x-95.5 bg-muted',
              index === 0 && queue.length < 3 && 'bottom-0',
            )}
          />
        ))}
        <AutoHeight className="rounded-xl">
          {top ? (
            <div
              key={top.id}
              ref={card}
              role="group"
              tabIndex={-1}
              aria-labelledby={`${id}title`}
              data-slot="decision-deck-card"
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onRelease}
              onPointerCancel={onRelease}
              className={cn(face, 'sn-focus-inset relative grid cursor-grab touch-pan-y content-start gap-3 p-4 select-none active:cursor-grabbing')}
            >
              <div>
                {top.from ? <p className="text-muted-foreground">{top.from}</p> : null}
                <p id={`${id}title`} className="text-base font-medium text-balance wrap-anywhere">
                  {top.title}
                </p>
              </div>
              {top.content}
            </div>
          ) : (
            <div ref={card} role="group" tabIndex={-1} aria-label={String(labels.done)} data-slot="decision-deck-done" className={cn(face, 'sn-focus-inset flex items-start gap-3 p-4')}>
              {children ?? (
                <>
                  <StatusIcon status="success" className="mt-0.5 size-5" />
                  <div>
                    <p className="text-base font-medium">{String(labels.done)}</p>
                    <p className="text-muted-foreground tabular-nums">
                      {fillLabel(locale, labels.approvedCount, { count: count('approve') })} · {fillLabel(locale, labels.deniedCount, { count: count('deny') })}
                    </p>
                  </div>
                </>
              )}
            </div>
          )}
        </AutoHeight>
      </div>

      {top ? (
        <div data-slot="decision-deck-actions" className="sn-cut-x">
          <Button
            variant="secondary"
            size="lg"
            aria-keyshortcuts="ArrowLeft"
            data-armed={lean === 'deny' || undefined}
            onClick={() => decide('deny')}
            className="flex-1 px-2 data-armed:rounded-loose! data-armed:bg-foreground data-armed:text-background"
          >
            <XIcon aria-hidden="true" className="max-sm:hidden" />
            {String(labels.deny)}
          </Button>
          <Button variant="secondary" size="lg" aria-keyshortcuts="ArrowDown" disabled={queue.length < 2} focusableWhenDisabled onClick={later} className="flex-1 px-2">
            <Clock3Icon aria-hidden="true" className="max-sm:hidden" />
            {String(labels.later)}
          </Button>
          {top.careful ? (
            <HoldButton key={top.id} size="lg" className="flex-1 rounded-e-lg px-2" resetAfter={0} onConfirm={() => decide('approve')}>
              {String(labels.hold)}
            </HoldButton>
          ) : (
            <Button
              size="lg"
              aria-keyshortcuts="ArrowRight"
              data-armed={lean === 'approve' || undefined}
              onClick={() => decide('approve')}
              className="flex-1 px-2 data-armed:rounded-loose!"
            >
              <CheckIcon aria-hidden="true" className="max-sm:hidden" />
              {String(labels.approve)}
            </Button>
          )}
        </div>
      ) : null}
    </div>
  );
}

export { DecisionDeck };
