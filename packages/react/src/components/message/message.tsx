'use client';

import { ChevronLeftIcon, ChevronRightIcon, RotateCcwIcon } from 'lucide-react';
import { createContext, use, useEffect, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useConversationStore } from '../conversation/context.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Spinner } from '../spinner/spinner.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../tooltip/tooltip.tsx';
import type { MessageRole } from './types.ts';

export * from './types.ts';

const defaultLabels = defineLabels({
  user: 'You',
  assistant: 'Assistant',
  system: 'Notice',
  writing: '{name} is replying',
  sending: 'Sending',
  failed: 'Not sent.',
  retry: 'Try again',
  stopped: 'Stopped before it was finished.',
  actions: 'Message actions',
  previous: 'Previous version',
  next: 'Next version',
  version: 'Version {index} of {count}',
  edit: 'Edit message',
  cancel: 'Cancel',
  save: 'Send again',
});

export type MessageLabels = typeof defaultLabels;
export type MessageStatus = 'pending' | 'streaming' | 'complete' | 'failed' | 'stopped';

const RoleContext = createContext<MessageRole>('assistant');

/** What a screen reader hears of a reply. Longer ones can be read in the log. */
const SPOKEN = 1000;

/** Messages that have been on screen, to tell a new one from an old one. */
const met = new WeakSet<Element>();

/**
 * Keeps focus on the message when the button that had it goes away. It is only
 * focusable for as long as that, so clicking a message never draws a ring.
 */
function holdFocus(message: HTMLElement | null | undefined): void {
  if (!message) return;
  message.tabIndex = -1;
  message.focus({ preventScroll: true });
  message.addEventListener('blur', () => message.removeAttribute('tabindex'), { once: true });
}

export interface MessageProps extends ComponentProps<'article'> {
  /**
   * Who wrote it. Yours are on the end side in a bubble, replies are plain text.
   * @default 'assistant'
   */
  from?: MessageRole;
  /** The writer's name, used to introduce the message to screen readers. */
  name?: string;
  /**
   * `pending` while it is being sent, `streaming` while it is being written.
   * @default 'complete'
   */
  status?: MessageStatus;
  /** What went wrong, shown with a `failed` message. */
  error?: string;
  /** Adds a retry button to a `failed` or `stopped` message. */
  onRetry?: () => void;
  /** Replaces the built-in texts. */
  labels?: Partial<MessageLabels>;
}

/** One message: who said it, what, and how it went. */
function Message({
  from = 'assistant',
  name,
  status = 'complete',
  error,
  onRetry,
  labels: own,
  className,
  children,
  ref,
  ...props
}: MessageProps) {
  const labels = useLabels('message', defaultLabels, own);
  const locale = useLocale();
  const store = useConversationStore();
  const article = useRef<HTMLElement>(null);
  const before = useRef<MessageStatus>(undefined);
  const author = name ?? labels[from];
  // A reply that still has to be read out, and whether a whole one was met.
  const owed = useRef(false);
  const greeted = useRef(false);

  const [fresh, setFresh] = useState(false);

  // What you send rises from the composer. A reply only fades in. Messages that
  // were already there, or that are loaded above, do not move.
  useLayoutEffect(() => {
    const element = article.current;
    const all = element?.closest('[role=log]')?.querySelectorAll('[data-slot=message]');
    if (!element) return;
    met.add(element);
    if (!store?.live || !all) return;
    const last = all[all.length - 1];
    // A question and the empty reply to it often arrive together.
    const asked = element.dataset.role === 'user' && all[all.length - 2] === element && last !== undefined && !met.has(last);
    if (last !== element && !asked) return;
    setFresh(true);
    if (element.dataset.role === 'user') {
      motion(element, { translate: ['0px 16px', '0px 0px'] }, { spring: 'settle' });
      motion(element, { opacity: [0, 1] }, { duration: 140 });
    } else {
      motion(element, { opacity: [0, 1] }, { duration: 180 });
    }
  }, [store]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // A reply is spoken once, when it is whole. Never word by word.
  useEffect(() => {
    const previous = before.current;
    before.current = status;
    if (status === 'failed' && (previous === 'pending' || previous === 'streaming')) {
      owed.current = false;
      announce(`${labels.failed} ${error ?? ''}`.trim(), 'assertive');
      return;
    }
    if (from === 'user') return;
    if (status === 'streaming' || status === 'pending') {
      owed.current = true;
      if (status === 'streaming' && previous !== status) announce(fillLabel(locale, labels.writing, { name: author }));
      return;
    }
    // One that arrives whole, in a chat that was already on screen.
    if (fresh && !greeted.current) {
      greeted.current = true;
      owed.current = true;
    }
    if (!owed.current) return;
    // Rendered Markdown can be one frame behind the status.
    // Still owed if the app renders again first, so the wait just starts over.
    const timer = setTimeout(() => {
      owed.current = false;
      const text = article.current?.querySelector('[data-slot=message-content]')?.textContent?.trim();
      if (text) announce(`${author}: ${text.length > SPOKEN ? `${text.slice(0, SPOKEN)}…` : text}`);
    }, 120);
    return () => clearTimeout(timer);
  }, [status, fresh, from, author, error, labels, locale]);

  const retry = onRetry ? (
    <Button
      data-slot="message-retry"
      variant="ghost"
      size="xs"
      onClick={() => {
        holdFocus(article.current);
        onRetry();
      }}
    >
      <RotateCcwIcon aria-hidden="true" />
      {labels.retry}
    </Button>
  ) : null;

  return (
    <RoleContext value={from}>
      <article
        ref={mergeRefs(article, ref)}
        data-slot="message"
        data-role={from}
        data-status={status}
        aria-label={author}
        className={cn(
          'group/message grid min-w-0 scroll-mt-14 grid-cols-[auto_minmax(0,1fr)] content-start justify-items-start gap-y-1 rounded-xl text-sm outline-offset-4 *:col-start-2 has-[>[data-slot=message-avatar]]:gap-x-2.5',
          'data-[role=user]:grid-cols-[minmax(0,1fr)_auto] data-[role=user]:justify-items-end data-[role=user]:*:col-start-1',
          'data-[role=system]:flex data-[role=system]:justify-center data-[role=system]:text-center data-[role=system]:text-muted-foreground',
          // In a group with a picture, the messages without one stand in line with the one that has it.
          'group-has-data-[slot=message-avatar]/message-group:not-has-[>[data-slot=message-avatar]]:ps-10.5',
          'data-[role=user]:group-has-data-[slot=message-avatar]/message-group:not-has-[>[data-slot=message-avatar]]:ps-0 data-[role=user]:group-has-data-[slot=message-avatar]/message-group:not-has-[>[data-slot=message-avatar]]:pe-10.5',
          'focus-visible:outline-2 focus-visible:outline-ring',
          className,
        )}
        {...props}
      >
        {children}
        {status === 'pending' ? (
          <div data-slot="message-status" className="flex items-center gap-1.5 text-xs leading-6 text-muted-foreground">
            <Spinner label="" className="size-3" />
            {labels.sending}
          </div>
        ) : null}
        {status === 'failed' || status === 'stopped' ? (
          <div
            data-slot="message-status"
            className={cn(
              'flex flex-wrap items-center gap-x-1.5 text-xs leading-6 in-data-[role=user]:justify-end',
              status === 'failed' ? 'text-destructive-ink' : 'text-muted-foreground',
            )}
          >
            <span>{status === 'failed' ? `${labels.failed}${error ? ` ${error}` : ''}` : labels.stopped}</span>
            {retry}
          </div>
        ) : null}
      </article>
    </RoleContext>
  );
}

export interface MessageGroupProps extends ComponentProps<'div'> {
  /**
   * Who wrote them. The same as `from` on each message.
   * @default 'assistant'
   */
  from?: MessageRole;
}

/** Several messages in a row from the same writer, cut from one block. */
function MessageGroup({ from = 'assistant', className, ...props }: MessageGroupProps) {
  return (
    <div
      data-slot="message-group"
      data-role={from}
      className={cn(
        'group/message-group flex min-w-0 flex-col gap-(--cut,2px)',
        // Tight corners where two bubbles face each other. The sides are the page's:
        // each bubble takes its direction from its words, so logical corners would follow those.
        'not-data-[role=user]:[&:dir(ltr)>[data-slot=message]:not(:first-child)_[data-slot=message-content][data-variant=bubble]]:rounded-tl-cut not-data-[role=user]:[&:dir(ltr)>[data-slot=message]:not(:last-child)_[data-slot=message-content][data-variant=bubble]]:rounded-bl-cut', // lint-ok: logical - chosen by the page's direction
        'data-[role=user]:[&:dir(ltr)>[data-slot=message]:not(:first-child)_[data-slot=message-content][data-variant=bubble]]:rounded-tr-cut data-[role=user]:[&:dir(ltr)>[data-slot=message]:not(:last-child)_[data-slot=message-content][data-variant=bubble]]:rounded-br-cut', // lint-ok: logical - chosen by the page's direction
        'not-data-[role=user]:[&:dir(rtl)>[data-slot=message]:not(:first-child)_[data-slot=message-content][data-variant=bubble]]:rounded-tr-cut not-data-[role=user]:[&:dir(rtl)>[data-slot=message]:not(:last-child)_[data-slot=message-content][data-variant=bubble]]:rounded-br-cut', // lint-ok: logical - chosen by the page's direction
        'data-[role=user]:[&:dir(rtl)>[data-slot=message]:not(:first-child)_[data-slot=message-content][data-variant=bubble]]:rounded-tl-cut data-[role=user]:[&:dir(rtl)>[data-slot=message]:not(:last-child)_[data-slot=message-content][data-variant=bubble]]:rounded-bl-cut', // lint-ok: logical - chosen by the page's direction
        className,
      )}
      {...props}
    />
  );
}

/** The writer's picture, beside the message. Put an `Avatar` inside. */
function MessageAvatar({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="message-avatar"
      // The message already carries the name.
      aria-hidden="true"
      className={cn('col-start-1! row-span-4 row-start-1 flex in-data-[role=user]:col-start-2!', className)}
      {...props}
    />
  );
}

export interface MessageContentProps extends ComponentProps<'div'> {
  /**
   * `bubble` is a filled block that hugs the text. `plain` is text on the page.
   * Yours default to `bubble`, replies to `plain`.
   */
  variant?: 'bubble' | 'plain';
}

/** What the message says: text, Markdown, files or anything else. */
function MessageContent({ variant, className, children, ...props }: MessageContentProps) {
  const from = use(RoleContext);
  const shape = variant ?? (from === 'user' ? 'bubble' : 'plain');
  return (
    <div
      data-slot="message-content"
      data-variant={shape}
      dir="auto"
      className={cn(
        'min-w-0 leading-6 wrap-anywhere',
        typeof children === 'string' && 'whitespace-pre-wrap',
        shape === 'bubble'
          ? 'max-w-[min(85%,36rem)] rounded-xl border border-transparent px-3.5 py-1.5 [transition:border-radius_var(--spring-loose),border-color_120ms] motion-reduce:transition-none'
          : 'w-full',
        shape === 'bubble' && (from === 'user' ? 'bg-block text-secondary-foreground' : 'bg-card text-card-foreground'),
        'in-data-[status=failed]:border-destructive-edge',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export interface MessageActionsProps extends ComponentProps<'div'> {
  /**
   * `hover` shows them on hover and keyboard focus, and always on the newest
   * message and on touch screens. `always` keeps them on screen.
   * @default 'hover'
   */
  visibility?: 'hover' | 'always';
  /** Replaces the built-in texts. */
  labels?: Partial<MessageLabels>;
}

/** The buttons under a message: copy, try again, edit, rate. */
function MessageActions({ visibility = 'hover', labels: own, className, ...props }: MessageActionsProps) {
  const labels = useLabels('message', defaultLabels, own);
  return (
    <div
      role="group"
      aria-label={labels.actions}
      data-slot="message-actions"
      className={cn(
        'flex min-h-8 flex-wrap items-center gap-0.5 text-muted-foreground in-data-[role=assistant]:-ms-2',
        visibility === 'hover' &&
          'opacity-0 transition-opacity duration-150 group-focus-within/message:opacity-100 group-hover/message:opacity-100 has-data-popup-open:opacity-100 in-[[data-slot=message]:last-child]:opacity-100 pointer-coarse:opacity-100',
        className,
      )}
      {...props}
    />
  );
}

export interface MessageActionProps extends Omit<ButtonProps, 'aria-label'> {
  /** What the button does. It is the accessible name and the tooltip. */
  label: string;
  /** For a choice that stays, such as a rating. It comes loose when on. */
  pressed?: boolean;
}

/** One action, an icon with a name. */
function MessageAction({ label, pressed, className, ref, ...props }: MessageActionProps) {
  const button = useRef<HTMLButtonElement>(null);
  const was = useRef(pressed);

  useLayoutEffect(() => {
    if (pressed && !was.current && button.current) motion(button.current, { scale: ['0.7', '1'] }, { spring: 'loose' });
    was.current = pressed;
  }, [pressed]);

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            ref={mergeRefs(button, ref)}
            data-slot="message-action"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            aria-pressed={pressed}
            className={cn('text-muted-foreground aria-pressed:rounded-loose aria-pressed:bg-foreground aria-pressed:text-background aria-pressed:hover:bg-foreground aria-pressed:hover:text-background forced-colors:aria-pressed:bg-[Highlight]', className)}
            {...props}
          />
        }
      />
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

export interface MessageBranchProps extends Omit<ComponentProps<'div'>, 'onChange'> {
  /** How many versions there are. */
  count: number;
  /** The version shown, from 0, when you keep track of it. */
  index?: number;
  /**
   * The version shown first.
   * @default 0
   */
  defaultIndex?: number;
  /** Called with the version to show. */
  onIndexChange?: (index: number) => void;
  /** Replaces the built-in texts. */
  labels?: Partial<MessageLabels>;
}

/** Steps through the versions of a message. The new one slides in from that side. */
function MessageBranch({ count, index: value, defaultIndex = 0, onIndexChange, labels: own, className, ref, ...props }: MessageBranchProps) {
  const labels = useLabels('message', defaultLabels, own);
  const locale = useLocale();
  const [wanted, setIndex] = useControllableState({ value, defaultValue: defaultIndex, onChange: onIndexChange });
  // Versions can be taken away while one of the later ones is shown.
  const index = Math.max(0, Math.min(count - 1, wanted));
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(index);
  const number = (n: number): string => numberFormat(locale).format(n);

  useLayoutEffect(() => {
    const element = root.current;
    const content = element?.closest('[data-slot=message]')?.querySelector('[data-slot=message-content]');
    const from = shown.current;
    shown.current = index;
    if (!element || !content || from === index) return;
    const side = (index > from ? 1 : -1) * (element.matches(':dir(rtl)') ? -1 : 1);
    motion(content, { translate: [`${24 * side}px 0px`, '0px 0px'] }, { spring: 'move' });
    motion(content, { opacity: [0, 1] }, { duration: 160 });
  }, [index]);

  if (count < 2) return null;

  const step = (by: number) => (): void => {
    const next = Math.min(count - 1, Math.max(0, index + by));
    setIndex(next);
    announce(fillLabel(locale, labels.version, { index: next + 1, count }));
  };

  return (
    <div
      ref={mergeRefs(root, ref)}
      role="group"
      aria-label={fillLabel(locale, labels.version, { index: index + 1, count })}
      data-slot="message-branch"
      className={cn('flex items-center gap-0.5 text-xs text-muted-foreground tabular-nums', className)}
      {...props}
    >
      <Button variant="ghost" size="icon-xs" aria-label={labels.previous} disabled={index <= 0} focusableWhenDisabled onClick={step(-1)}>
        <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
      </Button>
      <span aria-hidden="true" dir="ltr" className="inline-flex min-w-9 items-center justify-center gap-1">
        <NumberTicker value={index + 1} />
        <span>/</span>
        <span>{number(count)}</span>
      </span>
      <Button variant="ghost" size="icon-xs" aria-label={labels.next} disabled={index >= count - 1} focusableWhenDisabled onClick={step(1)}>
        <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
      </Button>
    </div>
  );
}

export interface MessageEditorProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {
  /** The text as it was sent. */
  defaultValue: string;
  /** Called with the new text. */
  onSave: (text: string) => void;
  /** Called on Escape or Cancel. */
  onCancel: () => void;
  /** Replaces the built-in texts. */
  labels?: Partial<MessageLabels>;
}

/** Takes the place of the content while a sent message is being changed. */
function MessageEditor({ defaultValue, onSave, onCancel, labels: own, className, children, ...props }: MessageEditorProps): ReactNode {
  const labels = useLabels('message', defaultLabels, own);
  const field = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(defaultValue);

  useEffect(() => {
    const element = field.current;
    element?.focus();
    element?.setSelectionRange(element.value.length, element.value.length);
  }, []);

  // The editor is about to go, so the message keeps the focus.
  const leave = (then: () => void): void => {
    holdFocus(field.current?.closest<HTMLElement>('[data-slot=message]'));
    then();
  };
  const save = (): void => {
    if (text.trim()) leave(() => onSave(text.trim()));
  };

  return (
    <div
      data-slot="message-editor"
      className={cn('grid w-full min-w-0 max-w-xl justify-self-stretch gap-1.5 sn-well rounded-xl p-2 text-start', className)}
      {...props}
    >
      <textarea
        ref={field}
        aria-label={labels.edit}
        value={text}
        rows={1}
        dir="auto"
        className="field-sizing-content max-h-60 w-full resize-none bg-transparent px-1.5 py-1 text-sm leading-6 focus-visible:outline-none pointer-coarse:text-base" // lint-ok: outline - the well around it draws the ring
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (isComposing(event)) return;
          // A touch keyboard has no Shift, so there Enter is the new line.
          if (event.key === 'Enter' && !event.shiftKey && !window.matchMedia('(pointer: coarse)').matches) {
            event.preventDefault();
            save();
          } else if (event.key === 'Escape') {
            event.preventDefault();
            event.stopPropagation();
            leave(onCancel);
          }
        }}
      />
      <div className="flex flex-wrap items-center justify-end gap-1.5">
        {children}
        <Button variant="ghost" size="sm" onClick={() => leave(onCancel)}>
          {labels.cancel}
        </Button>
        <Button size="sm" disabled={!text.trim()} onClick={save}>
          {labels.save}
        </Button>
      </div>
    </div>
  );
}

export { Message, MessageAction, MessageActions, MessageAvatar, MessageBranch, MessageContent, MessageEditor, MessageGroup };
