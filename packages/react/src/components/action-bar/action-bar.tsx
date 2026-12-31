'use client';

import { Button as ButtonPrimitive } from '@base-ui/react/button';
import { XIcon } from 'lucide-react';
import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type ComponentProps } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing, isEditable } from '../../lib/keys.ts';
import { defineLabels, fillLabel, pickLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';

const defaultLabels = defineLabels({ bar: 'Actions for selected items', selected: { other: '{count} selected' }, clear: 'Clear selection' });

export type ActionBarLabels = typeof defaultLabels;

interface ActionBarContextValue {
  count: number;
  onClear: (() => void) | undefined;
  labels: ActionBarLabels;
}

const ActionBarContext = createContext<ActionBarContextValue>({ count: 0, onClear: undefined, labels: defaultLabels });

export interface ActionBarProps extends ComponentProps<'div'> {
  /** How many things are selected. The bar is there while this is above zero. */
  count: number;
  /** Deselects everything. It adds the clear button, and Escape calls it. */
  onClear?: () => void;
  /** Replaces the built-in texts. */
  labels?: Partial<ActionBarLabels>;
}

/** The room each open bar asks for. With two lists on a page, the taller bar counts. */
const rooms = new Map<symbol, number>();
let roomBefore = '';

function keepRoom(height: number): () => void {
  const { style } = document.documentElement;
  if (!rooms.size) roomBefore = style.scrollPaddingBottom;
  const key = Symbol();
  const write = (): void => {
    style.scrollPaddingBottom = rooms.size ? `${Math.max(...rooms.values()) + 32}px` : roomBefore;
  };
  rooms.set(key, height);
  write();
  return () => {
    rooms.delete(key);
    write();
  };
}

/**
 * Appears when something is selected and holds what you can do with it. It
 * sticks to the bottom of the list, so put it right after the list.
 */
function ActionBar({ count, onClear, labels: own, className, children, ref, onFocus, ...props }: ActionBarProps) {
  const labels = useLabels('action-bar', defaultLabels, own);
  const locale = useLocale();
  const open = count > 0;
  const [present, setPresent] = useState(open);
  // While it leaves it still says how many there were.
  const [shown, setShown] = useState(count);
  if (open && !present) setPresent(true);
  if (open && shown !== count) setShown(count);

  const bar = useRef<HTMLDivElement>(null);
  const block = useRef<HTMLDivElement>(null);
  const entered = useRef(false);
  /** Where focus was before it came into the bar. */
  const before = useRef<HTMLElement | null>(null);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  useEffect(() => {
    if (count > 0) announce(fillLabel(locale, labels.selected, { count }));
  }, [count, labels.selected, locale]);

  useLayoutEffect(() => {
    const element = block.current;
    if (!element) {
      entered.current = false;
      return;
    }
    if (open) {
      element.inert = false;
      const leaving = element.getAnimations();
      if (leaving.length) {
        // Selected again on the way out: turn around from where it is.
        const { translate, opacity } = getComputedStyle(element);
        for (const animation of leaving) animation.cancel();
        motion(element, { translate: [translate, '0 0'], opacity: [opacity, 1] }, { spring: 'move' });
        entered.current = true;
      }
      if (entered.current) return;
      entered.current = true;
      // The pieces arrive one after another and close up into one block.
      [...element.querySelectorAll<HTMLElement>('[data-piece]')].forEach((piece, index) => {
        motion(
          piece,
          { translate: ['0 140%', '0 0'], opacity: [0, 1] },
          { spring: 'move', delay: Math.min(index, 5) * 25, fill: 'backwards' },
        );
      });
      return;
    }
    if (element.contains(document.activeElement)) {
      const target = before.current?.isConnected ? before.current : bar.current?.parentElement;
      if (target && !target.matches('a, button, input, select, textarea, [tabindex]')) target.tabIndex = -1;
      target?.focus();
    }
    element.inert = true;
    entered.current = false;
    const animation = motion(element, { translate: ['0 0', '0 150%'], opacity: [1, 0] }, { duration: 170, fill: 'forwards' });
    if (!animation) setPresent(false);
    else animation.finished.then(() => setPresent(false)).catch(() => {});
  }, [open, present]);

  // Room is kept at the bottom, so whatever takes focus is scrolled clear of the bar.
  useEffect(() => {
    const height = block.current?.offsetHeight;
    if (!open || !height) return;
    return keepRoom(height);
  }, [open, present]);

  useEffect(() => {
    if (!open || !onClear) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key !== 'Escape' || event.defaultPrevented || isComposing(event) || isEditable(event.target)) return;
      // An open dialog or menu closes first.
      const layer = (event.target as Element | null)?.closest?.('[role="dialog"], [role="menu"], [role="listbox"]');
      if (layer && !layer.contains(bar.current)) return;
      onClear();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClear]);

  if (!present) return null;

  return (
    <ActionBarContext value={{ count: shown, onClear, labels }}>
      <div
        ref={mergeRefs(bar, ref)}
        role="region"
        aria-label={labels.bar}
        data-slot="action-bar"
        data-state={open ? 'open' : 'closed'}
        onFocus={(event) => {
          onFocus?.(event);
          const from = event.relatedTarget;
          if (from instanceof HTMLElement && !event.currentTarget.contains(from)) before.current = from;
        }}
        className={cn(
          'pointer-events-none sticky bottom-[max(calc(var(--spacing)*4),env(safe-area-inset-bottom))] z-40 flex w-full justify-center',
          className,
        )}
        {...props}
      >
        <div
          ref={block}
          data-slot="action-bar-block"
          className="sn-cut-x pointer-events-auto max-w-full flex-wrap justify-center drop-shadow-lg [--give:0px]!"
        >
          {children}
        </div>
      </div>
    </ActionBarContext>
  );
}

const pieceStyles =
  "inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-transparent bg-foreground text-sm font-medium whitespace-nowrap text-background [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const buttonStyles = [
  pieceStyles,
  'sn-press sn-focus-inset sn-target relative cursor-pointer px-3.5 select-none focus-visible:outline-background',
  'not-aria-disabled:hover:bg-[color-mix(in_oklab,var(--color-foreground),var(--color-background)_16%)] disabled:cursor-not-allowed disabled:opacity-50',
  // With `focusableWhenDisabled`. The colour is mixed, because opacity would let the page show through the ink.
  'aria-disabled:cursor-not-allowed aria-disabled:text-[color-mix(in_oklab,var(--color-background),var(--color-foreground)_35%)]',
];

export interface ActionBarCountProps extends Omit<ComponentProps<'div'>, 'children'> {}

/** How many are selected, with rolling digits, and the button that clears them. */
function ActionBarCount({ className, ...props }: ActionBarCountProps) {
  const { count, onClear, labels } = use(ActionBarContext);
  const [start, end] = pickLabel(useLocale(), labels.selected, count).split('{count}');
  return (
    <>
      {onClear ? (
        <ButtonPrimitive
          data-slot="action-bar-clear"
          data-piece=""
          aria-label={labels.clear}
          onClick={onClear}
          className={cn(buttonStyles, 'w-11 px-0')}
        >
          <XIcon aria-hidden="true" />
        </ButtonPrimitive>
      ) : null}
      <div data-slot="action-bar-count" data-piece="" className={cn(pieceStyles, 'gap-0 px-3.5', className)} {...props}>
        <span className="whitespace-pre">{start}</span>
        <NumberTicker value={count} />
        <span className="whitespace-pre">{end}</span>
      </div>
    </>
  );
}

export interface ActionBarButtonProps extends Omit<ButtonPrimitive.Props, 'className'> {
  /**
   * `destructive` for actions that delete or cannot be undone.
   * @default 'default'
   */
  variant?: 'default' | 'destructive';
  className?: string;
}

/** One action, as a piece of the block. An icon alone needs an `aria-label`. */
function ActionBarButton({ variant = 'default', className, ...props }: ActionBarButtonProps) {
  return (
    <ButtonPrimitive
      data-slot="action-bar-button"
      data-piece=""
      data-variant={variant}
      className={cn(
        buttonStyles,
        variant === 'destructive' &&
          'bg-destructive text-destructive-foreground not-aria-disabled:hover:bg-destructive-hover focus-visible:outline-destructive-foreground',
        className,
      )}
      {...props}
    />
  );
}

export { ActionBar, ActionBarButton, ActionBarCount };
