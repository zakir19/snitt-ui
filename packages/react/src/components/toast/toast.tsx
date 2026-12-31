'use client';

import { Toast as ToastPrimitive } from '@base-ui/react/toast';
import { XIcon } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';
import { motion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useDirection, useLabels } from '../locale-provider/locale-provider.tsx';
import { StatusIcon, type StatusIconStatus } from '../status-icon/status-icon.tsx';

export type ToastType = 'info' | 'success' | 'error' | 'warning' | 'loading';

export type ToastPosition =
  | 'top-start'
  | 'top-center'
  | 'top-end'
  | 'bottom-start'
  | 'bottom-center'
  | 'bottom-end';

export interface ToastActionOptions {
  /** A verb that says what it does, such as “Undo”. */
  label: string;
  /** The toast closes afterwards, unless you call `preventDefault()`. */
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
}

export interface ToastOptions {
  /** Adding a toast with an id that is already showing updates that one. */
  id?: string;
  /** A second line under the title. */
  description?: ReactNode;
  /**
   * Milliseconds before it leaves by itself. `0` keeps it until dismissed.
   * Errors and toasts with an action stay by default.
   */
  duration?: number;
  /** One action, shown as its own piece at the end of the toast. */
  action?: ToastActionOptions;
  /** Called when the toast closes, whoever closed it. */
  onDismiss?: () => void;
  /** `high` interrupts the screen reader. Errors use it. */
  priority?: 'low' | 'high';
}

export interface ToastMessage extends ToastOptions {
  /** The message itself. */
  title: ReactNode;
}

type ToastState<Value> = ReactNode | ToastMessage | ((value: Value) => ReactNode | ToastMessage);

export interface ToastPromiseOptions<Value> {
  /** Shown with a spinner while the promise is pending. */
  loading: ReactNode | ToastMessage;
  /** Shown with a drawn tick when it resolves. */
  success: ToastState<Value>;
  /** Shown when it rejects. It stays until dismissed. */
  error: ToastState<unknown>;
}

const manager = ToastPrimitive.createToastManager();
let count = 0;
const nextId = (): string => `snitt-toast-${(count += 1)}`;

// The manager keeps nothing, so what is sent before a Toaster listens would be
// lost. A message sent from an effect on the first render waits here instead.
let listening = false;
let waiting: (() => void)[] = [];

function send(call: () => void): void {
  if (listening) call();
  else if (typeof window !== 'undefined') waiting = [...waiting.slice(-49), call];
}

/** A sibling after the provider, because effects run in that order and the provider has to listen first. */
function Listening(): null {
  useEffect(() => {
    listening = true;
    waiting.splice(0).forEach((call) => call());
    return () => {
      listening = false;
    };
  }, []);
  return null;
}

const isMessage = (value: unknown): value is ToastMessage =>
  typeof value === 'object' && value !== null && 'title' in value;

/** Turns our options into what Base UI takes. Every field is set, so an update leaves nothing stale behind. */
function toBase(id: string, type: ToastType | undefined, { title, description, duration, action, onDismiss, priority }: ToastMessage) {
  return {
    title,
    description,
    type,
    onClose: onDismiss,
    priority: priority ?? (type === 'error' ? ('high' as const) : ('low' as const)),
    timeout: duration ?? (action || type === 'error' ? 0 : undefined),
    actionProps: action
      ? {
          children: action.label,
          onClick: (event: MouseEvent<HTMLButtonElement>) => {
            action.onClick?.(event);
            if (!event.defaultPrevented) manager.close(id);
          },
        }
      : undefined,
  };
}

function add(type: ToastType | undefined, title: ReactNode, options: ToastOptions = {}): string {
  const id = options.id ?? nextId();
  send(() => manager.add({ id, ...toBase(id, type, { ...options, title }) }));
  return id;
}

function promise<Value>(value: Promise<Value>, options: ToastPromiseOptions<Value>): Promise<Value> {
  const loading = isMessage(options.loading) ? options.loading : { title: options.loading };
  const id = loading.id ?? nextId();
  const state = <T,>(type: ToastType, source: ToastState<T>) => (result: T) => {
    const made = typeof source === 'function' ? (source as (value: T) => ReactNode | ToastMessage)(result) : source;
    return toBase(id, type, isMessage(made) ? made : { title: made });
  };
  let handled = value;
  send(() => {
    handled = manager.promise(value, {
      loading: { id, ...toBase(id, 'loading', loading) },
      success: state('success', options.success),
      error: state('error', options.error),
    });
    handled.catch(() => undefined);
  });
  // The toast has already told the person. A caller who also wants the error still gets it.
  handled.catch(() => undefined);
  return handled;
}

/**
 * Shows a short message about something that happened. Call it from anywhere;
 * a `Toaster` on the page renders it.
 */
const toast = Object.assign((title: ReactNode, options?: ToastOptions) => add(undefined, title, options), {
  info: (title: ReactNode, options?: ToastOptions) => add('info', title, options),
  success: (title: ReactNode, options?: ToastOptions) => add('success', title, options),
  error: (title: ReactNode, options?: ToastOptions) => add('error', title, options),
  warning: (title: ReactNode, options?: ToastOptions) => add('warning', title, options),
  loading: (title: ReactNode, options?: ToastOptions) => add('loading', title, options),
  promise,
  /** Replaces the words of a toast that is showing. */
  update: (id: string, message: ToastMessage & { type?: ToastType }) =>
    send(() => manager.update(id, toBase(id, message.type, message))),
  /** Closes one toast, or all of them without an id. */
  dismiss: (id?: string) => send(() => manager.close(id)),
});

const defaultLabels = { notifications: 'Notifications', close: 'Dismiss' };

const positions: Record<ToastPosition, string> = {
  'top-start': 'top-[max(1rem,env(safe-area-inset-top))] sm:inset-s-4',
  'top-center': 'top-[max(1rem,env(safe-area-inset-top))] sm:inset-x-0 sm:mx-auto',
  'top-end': 'top-[max(1rem,env(safe-area-inset-top))] sm:inset-e-4',
  'bottom-start': 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:inset-s-4',
  'bottom-center': 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:inset-x-0 sm:mx-auto',
  'bottom-end': 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:inset-e-4',
};

// Every Toaster listens to the same calls, so two on a page would show each
// message twice. The newest one draws them; when it goes, the one before takes over.
let toasters: string[] = [];
const watching = new Set<() => void>();
const watch = (changed: () => void) => {
  watching.add(changed);
  return () => void watching.delete(changed);
};

function useIsDrawing(): boolean {
  const id = useId();
  useLayoutEffect(() => {
    toasters = [...toasters, id];
    watching.forEach((changed) => changed());
    return () => {
      toasters = toasters.filter((other) => other !== id);
      watching.forEach((changed) => changed());
    };
  }, [id]);
  return useSyncExternalStore(
    watch,
    () => toasters.at(-1) === id,
    () => false,
  );
}

export interface ToasterProps {
  /**
   * Where the stack sits. `start` and `end` follow the reading direction.
   * @default 'bottom-end'
   */
  position?: ToastPosition;
  /**
   * How long a toast stays, in milliseconds. The clock stops while the pointer
   * or focus is on the stack, and while the window is in the background.
   * @default 5000
   */
  duration?: number;
  /**
   * How many show at once. Older ones wait behind.
   * @default 3
   */
  limit?: number;
  /** Translated names for the region and the close button. */
  labels?: Partial<typeof defaultLabels>;
  className?: string;
}

/** The place toasts appear. Put one near the root of your app. */
function Toaster({ position = 'bottom-end', duration = 5000, limit = 3, labels, className }: ToasterProps) {
  const text = useLabels('toast', defaultLabels, labels);
  if (!useIsDrawing()) return null;
  return (
    <>
      <ToastPrimitive.Provider toastManager={manager} timeout={duration} limit={limit}>
        <ToastPrimitive.Portal>
          <ToastPrimitive.Viewport
            data-slot="toaster"
            data-position={position}
            aria-label={text.notifications}
            className={cn(
              'fixed z-60 outline-none max-sm:inset-x-4 sm:w-96', // lint-ok: outline - the ring is drawn on the newest toast, the region itself has no height
              'focus-visible:[&>[data-front]]:outline-2 focus-visible:[&>[data-front]]:outline-offset-2 focus-visible:[&>[data-front]]:outline-ring',
              positions[position],
              className,
            )}
          >
            <ToastList position={position} closeLabel={text.close} />
          </ToastPrimitive.Viewport>
        </ToastPrimitive.Portal>
      </ToastPrimitive.Provider>
      <Listening />
    </>
  );
}

function ToastList({ position, closeLabel }: { position: ToastPosition; closeLabel: string }) {
  const { toasts } = ToastPrimitive.useToastManager();
  const direction = useDirection();
  const side = position.startsWith('top') ? 'top' : 'bottom';
  const towardsEdge = side === 'top' ? 'up' : 'down';
  const end = direction === 'rtl' ? 'left' : 'right';
  const start = direction === 'rtl' ? 'right' : 'left';
  const swipe = position.endsWith('center')
    ? [towardsEdge, 'left' as const, 'right' as const]
    : [towardsEdge, position.endsWith('end') ? end : start];
  const standing = toasts.filter((item) => item.transitionStatus !== 'ending' && !item.limited);

  return toasts.map((item, index) => {
    const place = standing.indexOf(item);
    return (
      <ToastItem
        key={item.id}
        item={item}
        side={side}
        swipe={swipe as ('up' | 'down' | 'left' | 'right')[]}
        closeLabel={closeLabel}
        front={index === 0}
        joinNear={place > 0}
        joinFar={place >= 0 && place < standing.length - 1}
      />
    );
  });
}

/** The solid disc of the status icons, with an i cut out of it. */
function InfoMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="mt-0.5 size-4 shrink-0 text-info-edge">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M12 1a11 11 0 1 1 0 22 11 11 0 0 1 0-22Zm0 4.6a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Zm-1.4 5v7.2a1.4 1.4 0 0 0 2.8 0v-7.2a1.4 1.4 0 0 0-2.8 0Z"
      />
    </svg>
  );
}

const MARKS: Partial<Record<string, StatusIconStatus>> = {
  loading: 'pending',
  success: 'success',
  error: 'error',
  warning: 'warning',
};

interface ToastItemProps {
  item: ReturnType<typeof ToastPrimitive.useToastManager>['toasts'][number];
  side: 'top' | 'bottom';
  swipe: ('up' | 'down' | 'left' | 'right')[];
  closeLabel: string;
  front: boolean;
  joinNear: boolean;
  joinFar: boolean;
}

function ToastItem({ item, side, swipe, closeLabel, front, joinNear, joinFar }: ToastItemProps) {
  const root = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const last = useRef({ type: item.type, key: item.updateKey });
  const mark = item.type ? MARKS[item.type] : undefined;

  useLayoutEffect(() => {
    const before = last.current;
    last.current = { type: item.type, key: item.updateKey };
    if (before.key === item.updateKey) return;
    // A new outcome brings new words. The same news again only nudges the piece.
    if (before.type !== item.type) {
      if (words.current) {
        motion(words.current, { opacity: [0, 1], filter: ['blur(3px)', 'blur(0px)'] }, { duration: 220 });
        motion(words.current, { translate: ['0 0.5em', '0 0'] }, { spring: 'pop' });
      }
    } else if (root.current) {
      motion(root.current, { scale: ['0.95', '1'] }, { spring: 'loose' });
    }
  }, [item.type, item.updateKey]);

  return (
    <ToastPrimitive.Root
      ref={root}
      toast={item}
      swipeDirection={swipe}
      data-slot="toast"
      data-side={side}
      data-front={front || undefined}
      data-join-near={joinNear || undefined}
      data-join-far={joinFar || undefined}
      className="snitt-toast sn-focus cursor-default text-popover-foreground select-none"
    >
      <ToastPrimitive.Content data-slot="toast-content" className="snitt-toast-content">
        <div data-slot="toast-body" className="snitt-toast-piece min-w-0 flex-1">
          <div data-slot="toast-face" className="flex items-start gap-2.5 py-3 ps-3.5 pe-2">
            {mark ? <StatusIcon status={mark} className="mt-0.5" /> : null}
            {item.type === 'info' ? <InfoMark /> : null}
            <div ref={words} className="min-w-0 flex-1 wrap-anywhere">
              <ToastPrimitive.Title data-slot="toast-title" render={<div />} className="text-sm leading-5 font-medium" />
              <ToastPrimitive.Description
                data-slot="toast-description"
                render={<div />}
                className="text-sm leading-5 text-pretty text-muted-foreground"
              />
            </div>
            <ToastPrimitive.Close
              data-slot="toast-close"
              aria-label={closeLabel}
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon-xs' }), '-my-0.5 text-muted-foreground')}
            >
              <XIcon aria-hidden="true" />
            </ToastPrimitive.Close>
          </div>
        </div>
        {item.actionProps ? (
          <ToastPrimitive.Action
            data-slot="toast-action"
            className="snitt-toast-piece sn-focus-inset flex shrink-0 cursor-pointer items-center justify-center px-4 text-sm font-medium text-primary-ink hover:bg-accent active:bg-secondary"
          />
        ) : null}
      </ToastPrimitive.Content>
    </ToastPrimitive.Root>
  );
}

export { toast, Toaster };
