'use client';

import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon } from 'lucide-react';
import { Component, createContext, createRef, use, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion, prefersReducedMotion, travel } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { Swap } from '../swap/swap.tsx';
import { markNew, matchWords, MOST_WORDS, wordsOf } from './words.ts';

const defaultLabels = defineLabels({
  version: '{version} of {count}',
  now: 'Version {version} of {count}',
  previous: 'Version before',
  next: 'Next version',
  compare: 'Hold to see before',
  comparing: 'This was before',
});

export type RewriteLabels = typeof defaultLabels;

interface RewriteState {
  versions: readonly string[];
  at: number;
  go: (version: number) => void;
  comparing: boolean;
  compare: (on: boolean) => void;
  labels: RewriteLabels;
}

const RewriteContext = createContext<RewriteState | null>(null);

function useRewrite(part: string): RewriteState {
  const state = use(RewriteContext);
  if (!state) throw new Error(`${part} goes inside Rewrite.`);
  return state;
}

export interface RewriteProps extends Omit<ComponentProps<'div'>, 'defaultValue' | 'onChange'> {
  /** Every version of the text, oldest first. Add one, and it is shown. */
  versions: readonly string[];
  /** Which version is shown when you keep it, counted from 0. */
  value?: number;
  /** Which version is shown at first. The newest when you leave it out. */
  defaultValue?: number;
  /** Called when another version is shown. */
  onValueChange?: (version: number) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<RewriteLabels>;
}

/** Holds the versions of one text. The parts inside show one, step through them and compare. */
function Rewrite({ versions, value, defaultValue, onValueChange, labels: own, className, children, ...props }: RewriteProps) {
  const labels = useLabels('rewrite', defaultLabels, own);
  const newest = Math.max(0, versions.length - 1);
  const [at, setAt] = useControllableState({ value, defaultValue: defaultValue ?? newest, onChange: onValueChange });
  const [comparing, compare] = useState(false);

  // A version that was just written is the one people want to see.
  const [count, setCount] = useState(versions.length);
  if (count !== versions.length) {
    setCount(versions.length);
    if (versions.length > count) setAt(newest);
  }

  const shown = Math.min(Math.max(0, at), newest);
  const state = useMemo(
    () => ({ versions, at: shown, go: setAt, comparing, compare, labels }),
    [versions, shown, setAt, comparing, labels],
  );
  return (
    <RewriteContext value={state}>
      <div data-slot="rewrite" className={cn('grid min-w-0 gap-3', className)} {...props}>
        {children}
      </div>
    </RewriteContext>
  );
}

interface Spot {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Snapshot {
  text: string;
  words: string[];
  spots: Spot[];
  height: number;
}

/** Where each word is, measured in the text itself, so at rest it is an ordinary paragraph. */
function spotsOf(box: HTMLElement, starts: readonly { text: string; start: number }[]): Spot[] {
  const origin = box.getBoundingClientRect();
  const walker = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let node = walker.nextNode();
  let before = 0;
  return starts.map(({ text, start }) => {
    while (node && start >= before + (node.nodeValue?.length ?? 0)) {
      before += node.nodeValue?.length ?? 0;
      node = walker.nextNode();
    }
    if (!node) return { left: 0, top: 0, width: 0, height: 0 };
    const from = start - before;
    range.setStart(node, from);
    range.setEnd(node, Math.min(from + text.length, node.nodeValue?.length ?? 0));
    const { left, top, width, height } = range.getBoundingClientRect();
    return { left: left - origin.left, top: top - origin.top, width, height };
  });
}

/** How a new word looks when they are marked. The copies on their way wear it too. */
const MARK = 'border-b-2 border-success-edge box-decoration-clone font-medium no-underline';

interface TravellingTextProps extends Omit<ComponentProps<'div'>, 'children' | 'ref'> {
  text: string;
  /** The version to mark the new words against. */
  before?: string;
}

/**
 * The text is one paragraph, for reading, selecting and screen readers. Only
 * while it changes do copies of its words lie over it and travel.
 */
class TravellingText extends Component<TravellingTextProps> {
  private readonly box = createRef<HTMLDivElement>();
  private readonly page = createRef<HTMLParagraphElement>();
  private layer?: HTMLElement;
  /** The copies of the words now on their way, in the order of the text. */
  private copies: HTMLElement[] = [];

  override getSnapshotBeforeUpdate(previous: TravellingTextProps): Snapshot | null {
    const { current: page } = this.page;
    const { current: box } = this.box;
    if (previous.text === this.props.text || !page || !box) return null;
    // More of the same text is arriving, which is not another version.
    if (this.props.text.startsWith(previous.text)) return null;
    const words = wordsOf(previous.text);
    const origin = page.getBoundingClientRect();
    return {
      text: previous.text,
      words: words.map((word) => word.text),
      // Changing again halfway starts from where the words are now.
      spots: this.layer
        ? this.copies.map((copy) => {
            const { left, top, width, height } = copy.getBoundingClientRect();
            return { left: left - origin.left, top: top - origin.top, width, height };
          })
        : words.length > MOST_WORDS
          ? []
          : spotsOf(page, words),
      height: box.offsetHeight,
    };
  }

  override componentDidUpdate(_props: TravellingTextProps, _state: unknown, before: Snapshot | null): void {
    const { current: page } = this.page;
    const { current: box } = this.box;
    if (!before || !page || !box) return;
    this.clear();
    for (const animation of box.getAnimations()) animation.cancel();
    const height = box.offsetHeight;
    const words = wordsOf(this.props.text);
    if (prefersReducedMotion() || Math.max(words.length, before.words.length) > MOST_WORDS || !before.spots.length) {
      motion(page, { opacity: [0.2, 1] }, { duration: 180 });
      return;
    }
    travel(box, 'height', [before.height - height], { spring: 'settle', rest: height });

    const spots = spotsOf(page, words);
    const { from, gone } = matchWords(before.words, words.map((word) => word.text));
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.setAttribute('data-ghost', '');
    Object.assign(layer.style, { position: 'absolute', inset: '0', pointerEvents: 'none', userSelect: 'none' });
    const add = (text: string, { left, top, height: tall }: Spot): HTMLElement => {
      const copy = document.createElement('span');
      copy.textContent = text;
      Object.assign(copy.style, { position: 'absolute', left: `${left}px`, top: `${top}px`, lineHeight: `${tall}px`, whiteSpace: 'pre' });
      layer.append(copy);
      return copy;
    };

    const leaving = gone.map((index) => add(before.words[index]!, before.spots[index]!));
    this.copies = words.map(({ text }, index) => add(text, spots[index]!));
    page.style.opacity = '0';
    box.append(layer);
    this.layer = layer;

    // What goes drops out first, what stays sets off at once, and what is new lands in the room that is left.
    const running = leaving.map((copy) => motion(copy, { opacity: [1, 0], translate: ['0 0', '0 0.5em'] }, { duration: 130, fill: 'forwards' }));
    let arriving = 0;
    this.copies.forEach((copy, index) => {
      const spot = spots[index]!;
      const old = from[index]! < 0 ? undefined : before.spots[from[index]!];
      if (old) running.push(travel(copy, 'translate', [old.left - spot.left, old.top - spot.top], { spring: 'move' }));
      else {
        if (this.props.before !== undefined && /[\p{L}\p{N}]/u.test(copy.textContent ?? '')) copy.className = MARK;
        const delay = 90 + Math.min(arriving++, 8) * 18;
        running.push(
          motion(copy, { opacity: [0, 1], filter: ['blur(2px)', 'blur(0px)'] }, { duration: 160, delay, fill: 'backwards' }),
          motion(copy, { translate: ['0 -0.5em', '0 0'] }, { spring: 'pop', delay, fill: 'backwards' }),
        );
      }
    });
    void Promise.allSettled(running.map((animation) => animation?.finished)).then(() => {
      if (this.layer === layer) this.clear();
    });
  }

  override componentWillUnmount(): void {
    this.clear();
  }

  private clear(): void {
    this.layer?.remove();
    this.layer = undefined;
    this.copies = [];
    if (this.page.current) this.page.current.style.opacity = '';
  }

  override render(): ReactNode {
    const { text, before, className, ...props } = this.props;
    return (
      <div data-slot="rewrite-text" className={cn('min-w-0 text-pretty', className)} {...props}>
        <div ref={this.box} className="relative">
          <p ref={this.page} className="wrap-anywhere whitespace-pre-line">
            {before === undefined
              ? text
              : markNew(before, text).map((stretch, index) =>
                  stretch.added ? (
                    <ins
                      // Stretches have no identity of their own: the whole text is new.
                      key={index}
                      className={MARK}
                    >
                      {stretch.text}
                    </ins>
                  ) : (
                    stretch.text
                  ),
                )}
          </p>
        </div>
      </div>
    );
  }
}

export interface RewriteTextProps extends Omit<ComponentProps<'div'>, 'children' | 'ref'> {
  /** The text. Leave it out inside Rewrite, which knows the versions. */
  children?: string;
  /**
   * Marks the words the version before did not have.
   * @default false
   */
  marks?: boolean;
}

/** One text. When it changes, the words it keeps travel to their new places. */
function RewriteText({ children, marks = false, ...props }: RewriteTextProps) {
  const state = use(RewriteContext);
  // On its own there is no list of versions, so the last text is remembered.
  const [last, setLast] = useState<{ text: string; before?: string }>({ text: children ?? '' });
  if (children !== undefined && last.text !== children) {
    setLast({ text: children, before: children.startsWith(last.text) ? last.before : last.text });
  }
  if (children !== undefined || !state) return <TravellingText text={children ?? ''} before={marks ? last.before : undefined} {...props} />;
  const { versions, at, comparing } = state;
  const shown = comparing ? at - 1 : at;
  return <TravellingText text={versions[shown] ?? ''} before={marks && !comparing ? versions[at - 1] : undefined} {...props} />;
}

export interface RewriteVersionsProps extends ComponentProps<'div'> {}

/** Steps through the versions, and says which one this is. */
function RewriteVersions({ className, ...props }: RewriteVersionsProps) {
  const { versions, at, go, labels } = useRewrite('RewriteVersions');
  const locale = useLocale();
  const count = versions.length;
  useEffect(() => {
    prepareAnnouncer();
  }, []);
  const step = (by: number): void => {
    go(at + by);
    announce(fillLabel(locale, labels.now, { version: at + by + 1, count }));
  };
  return (
    <div data-slot="rewrite-versions" className={cn('flex items-center gap-2 text-sm', className)} {...props}>
      <div className="sn-cut-x">
        <Button variant="secondary" size="icon-sm" aria-label={labels.previous} disabled={at === 0} focusableWhenDisabled onClick={() => step(-1)}>
          <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
        <Button variant="secondary" size="icon-sm" aria-label={labels.next} disabled={at >= count - 1} focusableWhenDisabled onClick={() => step(1)}>
          <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
        </Button>
      </div>
      <Swap value={at} className="text-muted-foreground tabular-nums">
        {fillLabel(locale, labels.version, { version: at + 1, count })}
      </Swap>
    </div>
  );
}

/** Shorter than this and it was a tap, which leaves the old text up until the next one. */
const TAP = 250;
const PRESSES = new Set([' ', 'Enter']);

export interface RewriteCompareProps extends Omit<ButtonProps, 'children'> {}

/** Shows the version before while it is held. A short press keeps it up until the next one. */
function RewriteCompare({ variant = 'secondary', size = 'sm', disabled, ...props }: RewriteCompareProps) {
  const { at, comparing, compare, labels } = useRewrite('RewriteCompare');
  const since = useRef(0);
  /** It was already up when this press began, so letting go takes it down. */
  const wasUp = useRef(false);

  const down = (): void => {
    if (at === 0) return;
    wasUp.current = comparing;
    since.current = performance.now();
    compare(true);
  };
  const up = (): void => {
    if (!since.current) return;
    const tapped = performance.now() - since.current < TAP;
    since.current = 0;
    if (!tapped || wasUp.current) compare(false);
  };

  return (
    <Button
      data-slot="rewrite-compare"
      variant={variant}
      size={size}
      disabled={disabled || at === 0}
      aria-pressed={comparing}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        down();
      }}
      onLostPointerCapture={up}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!PRESSES.has(event.key)) return;
        event.preventDefault();
        if (!event.repeat) down();
      }}
      onKeyUp={(event) => {
        if (!PRESSES.has(event.key)) return;
        event.preventDefault();
        up();
      }}
      onClick={(event) => {
        // A screen reader presses without a pointer or a key.
        if (event.detail === 0) compare(!comparing);
      }}
      onBlur={() => {
        since.current = 0;
        compare(false);
      }}
      {...props}
    >
      <HistoryIcon aria-hidden="true" />
      <Swap value={comparing}>{comparing ? labels.comparing : labels.compare}</Swap>
    </Button>
  );
}

export { Rewrite, RewriteCompare, RewriteText, RewriteVersions };
