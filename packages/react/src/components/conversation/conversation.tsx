'use client';

import { ArrowDownIcon } from 'lucide-react';
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentProps } from 'react';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { ConversationContext, createStore, useConversationStore, type ConversationState } from './context.ts';
import { createScroller } from './scroller.ts';

const defaultLabels = defineLabels({
  log: 'Conversation',
  jump: 'Jump to the latest',
  jumpUnread: { one: 'Jump to the latest, {count} new message', other: 'Jump to the latest, {count} new messages' },
});

export type ConversationLabels = typeof defaultLabels;

/** A chat. It needs a height, from a class or from a flex parent. */
function Conversation({ className, ...props }: ComponentProps<'div'>) {
  const [store] = useState(createStore);
  return (
    <ConversationContext value={store}>
      <div data-slot="conversation" className={cn('relative flex min-h-0 w-full min-w-0 flex-col', className)} {...props} />
    </ConversationContext>
  );
}

export interface ConversationContentProps extends ComponentProps<'div'> {
  /**
   * Set it while a reply is being written, so screen readers wait for it to be
   * whole.
   * @default false
   */
  busy?: boolean;
  /**
   * Where a message of your own goes. `question` moves it near the top and
   * makes room for the reply. `end` just follows the end, for a thread where
   * people answer in their own time.
   * @default 'question'
   */
  anchor?: 'question' | 'end';
  /** Called when the reader gets near the top, to load what came before. */
  onReachStart?: () => void;
  /** Replaces the built-in texts. */
  labels?: Partial<ConversationLabels>;
}

/** The messages. It scrolls, and follows the newest one only while you are there. */
function ConversationContent({ anchor = 'question', busy = false, onReachStart, labels: own, className, children, ref, onScroll, ...props }: ConversationContentProps) {
  const labels = useLabels('conversation', defaultLabels, own);
  const store = useConversationStore();
  const viewport = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const spacer = useRef<HTMLDivElement>(null);
  const reachStart = useEffectEvent(() => onReachStart?.());

  useLayoutEffect(() => {
    if (!store || !viewport.current || !content.current || !spacer.current) return;
    return createScroller({
      viewport: viewport.current,
      content: content.current,
      spacer: spacer.current,
      store,
      anchor,
      onReachStart: () => reachStart(),
    });
  }, [store, anchor]);
  // One ref for as long as yours stays the same, or `useListMotion` on it
  // starts over at every render and misses what is being added.
  const both = useMemo(() => mergeRefs(content, ref), [ref]);

  // Effects of the messages run before this one, so the first ones do not animate.
  useEffect(() => {
    if (store) store.live = true;
    return () => {
      if (store) store.live = false;
    };
  }, [store]);

  return (
    <div
      ref={viewport}
      data-slot="conversation-viewport"
      role="group"
      aria-label={labels.log}
      // Something that scrolls has to be reachable without a pointer.
      tabIndex={0}
      // The outer box is what scrolls, so that is where a listener belongs.
      onScroll={onScroll}
      className="relative min-h-0 flex-1 sn-focus-inset overflow-x-clip overflow-y-auto overscroll-contain rounded-[inherit] p-4 [overflow-anchor:none]"
    >
      <div
        ref={both}
        data-slot="conversation-content"
        role="log"
        aria-label={labels.log}
        // Each reply is announced once, when it is whole, by the message itself.
        aria-live="off"
        aria-busy={busy || undefined}
        className={cn(
          'relative mx-auto flex w-full max-w-3xl flex-col gap-4',
          // A long thread only lays out what is near the screen.
          '[&>*:nth-last-child(n+8)]:[contain-intrinsic-size:auto_5rem] [&>*:nth-last-child(n+8)]:[content-visibility:auto]',
          className,
        )}
        {...props}
      >
        {children}
      </div>
      <div ref={spacer} aria-hidden="true" data-slot="conversation-spacer" />
    </div>
  );
}

/** The middle of an empty chat: a greeting and some ways to start. */
function ConversationEmpty({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="conversation-empty"
      className={cn(
        'flex min-h-48 flex-col items-center justify-center gap-3 px-4 py-8 text-center text-sm text-pretty text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}

export interface ConversationScrollButtonProps extends Omit<ButtonProps, 'children'> {
  /** Replaces the built-in texts. */
  labels?: Partial<ConversationLabels>;
}

const serverState: ConversationState = { atEnd: true, unread: 0 };
const never = (): (() => void) => () => {};

/** Takes you back to the newest message, and says how many you have not seen. */
function ConversationScrollButton({ labels: own, className, onClick, ...props }: ConversationScrollButtonProps) {
  const labels = useLabels('conversation', defaultLabels, own);
  const locale = useLocale();
  const store = useConversationStore();
  const { atEnd, unread } = useSyncExternalStore(store?.subscribe ?? never, store?.get ?? (() => serverState), () => serverState);

  const box = useRef<HTMLDivElement>(null);

  // Reaching the end some other way takes the button too. Focus must not go with it.
  useLayoutEffect(() => {
    if (atEnd && box.current?.contains(document.activeElement)) store?.focus();
  }, [atEnd, store]);

  return (
    <div
      ref={box}
      data-slot="conversation-scroll-button"
      data-hidden={atEnd || undefined}
      inert={atEnd}
      className="pointer-events-none absolute inset-x-0 bottom-3 z-2 flex justify-center transition-[opacity,translate] duration-150 ease-snap data-hidden:translate-y-2 data-hidden:opacity-0 not-data-hidden:[transition:opacity_120ms,translate_var(--spring-pop)] motion-reduce:translate-y-0!"
    >
      <Button
        variant="outline"
        size="sm"
        aria-label={unread ? fillLabel(locale, labels.jumpUnread, { count: unread }) : labels.jump}
        className={cn('pointer-events-auto min-w-8 rounded-full px-2', atEnd && 'pointer-events-none', className)}
        onClick={(event) => {
          onClick?.(event);
          if (event.defaultPrevented || !store) return;
          // The button goes away, so focus moves to what it scrolled.
          store.focus();
          const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          store.scrollToEnd(still ? 'instant' : 'smooth');
        }}
        {...props}
      >
        <ArrowDownIcon aria-hidden="true" />
        {unread ? (
          <span data-slot="conversation-unread" className="pe-1 tabular-nums">
            <NumberTicker value={unread} />
          </span>
        ) : null}
      </Button>
    </div>
  );
}

export { Conversation, ConversationContent, ConversationEmpty, ConversationScrollButton };
