'use client';

import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';
import {
  createContext,
  use,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentProps,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type AlertDialogSize = 'sm' | 'default';

const defaultLabels = { cancel: 'Cancel', failed: 'That did not work. Try again.' };

interface AlertDialogState {
  pending: boolean;
  failed: boolean;
  setPending: (pending: boolean) => void;
  setFailed: (failed: boolean) => void;
  close: () => void;
  origin: RefObject<DOMRect | null>;
  popup: RefObject<HTMLDivElement | null>;
  cancel: RefObject<HTMLButtonElement | null>;
  /** Goes up each time the window has closed, so late answers can be told apart. */
  run: RefObject<number>;
}

const AlertDialogContext = createContext<AlertDialogState | null>(null);

function useAlertDialog(): AlertDialogState {
  const context = use(AlertDialogContext);
  if (!context) throw new Error('AlertDialog parts must be inside <AlertDialog>.');
  return context;
}

/**
 * Asks before something that cannot be undone. Pass `open` and `onOpenChange` to
 * control it yourself. It does not close while an action is still running.
 */
function AlertDialog<Payload>({
  onOpenChange,
  onOpenChangeComplete,
  actionsRef,
  ...props
}: AlertDialogPrimitive.Root.Props<Payload>) {
  const actions = useRef<AlertDialogPrimitive.Root.Actions>(null);
  const origin = useRef<DOMRect | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const cancel = useRef<HTMLButtonElement | null>(null);
  const run = useRef(0);
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  useImperativeHandle(actionsRef, () => ({ close: () => actions.current?.close(), unmount: () => actions.current?.unmount() }), []);

  const state = useMemo<AlertDialogState>(
    () => ({ pending, failed, setPending, setFailed, close: () => actions.current?.close(), origin, popup, cancel, run }),
    [pending, failed],
  );

  return (
    <AlertDialogContext value={state}>
      <AlertDialogPrimitive.Root
        actionsRef={actions}
        onOpenChange={(open, details) => {
          // While the action runs, Escape must not walk away from it.
          if (!open && pending && details.reason !== 'imperative-action') {
            details.cancel();
            return;
          }
          if (open) origin.current = details.trigger?.getBoundingClientRect() ?? null;
          else {
            setPending(false);
            setFailed(false);
          }
          onOpenChange?.(open, details);
        }}
        onOpenChangeComplete={(open) => {
          // A parent that closes it by setting `open` never calls `onOpenChange`.
          if (!open) {
            run.current += 1;
            setPending(false);
            setFailed(false);
          }
          onOpenChangeComplete?.(open);
        }}
        {...props}
      />
    </AlertDialogContext>
  );
}

export interface AlertDialogTriggerProps extends Omit<AlertDialogPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the question. Give it your own button with `render`. */
function AlertDialogTrigger({ className, ...props }: AlertDialogTriggerProps) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" className={className} {...props} />;
}

export interface AlertDialogContentProps extends Omit<AlertDialogPrimitive.Popup.Props, 'className'> {
  /**
   * How wide it may get. It never gets wider than the screen.
   * @default 'default'
   */
  size?: AlertDialogSize;
  className?: string;
}

/**
 * The window itself, with the dimmed page behind it. A click beside it does not
 * close it: the window bumps, and the safe choice comes loose and takes focus.
 */
function AlertDialogContent({ size = 'default', className, children, ref, ...props }: AlertDialogContentProps) {
  const { origin, popup, cancel } = useAlertDialog();
  // Memoised, so a ref passed in is not let go of and handed over again on every render.
  const popupRef = useMemo(
    () => mergeRefs(popup, (node: HTMLDivElement | null) => growFrom(node, origin), ref),
    [popup, origin, ref],
  );

  const nudge = (): void => {
    const safe = cancel.current;
    if (popup.current) {
      // A window bumps where it stands. A sheet at the bottom edge has no room to grow, so it hops.
      const sheet = window.matchMedia('(width < 40rem)').matches;
      motion(popup.current, sheet ? { translate: ['0 -0.625rem', '0 0'] } : { scale: ['1.025', '1'], transformOrigin: ['50% 50%', '50% 50%'] }, {
        spring: 'loose',
      });
    }
    if (!safe) return;
    // And the way out comes loose: the safe choice rounds off and settles back.
    if (!prefersReducedMotion()) {
      motion(
        safe,
        { scale: ['1.07', '1'], borderRadius: [`${safe.offsetHeight / 2}px`, getComputedStyle(safe).borderRadius] },
        { spring: 'loose' },
      );
    }
    safe.focus({ preventScroll: true, focusVisible: true } as FocusOptions);
  };

  return (
    <AlertDialogPrimitive.Portal>
      <AlertDialogPrimitive.Backdrop data-slot="alert-dialog-backdrop" className="sn-fade fixed inset-0 z-50 bg-overlay" />
      <AlertDialogPrimitive.Viewport
        data-slot="alert-dialog-viewport"
        className="fixed inset-0 z-50 flex h-dvh items-end justify-center overflow-clip pt-10 sm:items-center sm:p-6"
        onPointerDown={(event) => {
          if (event.target === event.currentTarget && event.button === 0) nudge();
        }}
        onMouseDown={(event: ReactMouseEvent<HTMLDivElement>) => {
          // Without this the press would take focus away from the safe choice again.
          if (event.target === event.currentTarget) event.preventDefault();
        }}
      >
        <AlertDialogPrimitive.Popup
          data-slot="alert-dialog-content"
          data-size={size}
          initialFocus={() => cancel.current ?? true}
          className={cn(
            'sn-settle sn-window relative flex max-h-full w-full flex-col overflow-y-auto overscroll-contain border border-transparent bg-popover text-sm text-popover-foreground shadow-xl outline-none', // lint-ok: outline - focus lands on the popup only when it holds nothing to focus
            'max-sm:rounded-t-2xl max-sm:pb-[env(safe-area-inset-bottom)] sm:rounded-2xl',
            // With less motion the sheet fades where it stands, like the window.
            'motion-safe:max-sm:data-ending-style:translate-y-full motion-safe:max-sm:data-ending-style:scale-100 motion-safe:max-sm:data-ending-style:opacity-100 motion-safe:max-sm:data-starting-style:translate-y-full motion-safe:max-sm:data-starting-style:scale-100 motion-safe:max-sm:data-starting-style:opacity-100',
            'data-nested-dialog-open:origin-top! data-nested-dialog-open:scale-[calc(1-0.04*var(--nested-dialogs))]',
            size === 'sm' ? 'sm:max-w-sm' : 'sm:max-w-md',
            className,
          )}
          {...props}
          ref={popupRef}
        >
          {children}
        </AlertDialogPrimitive.Popup>
      </AlertDialogPrimitive.Viewport>
    </AlertDialogPrimitive.Portal>
  );
}

/**
 * Points the window’s transform origin at the button. It reads the layout
 * position, not the animated one. The button is used once: a dialog the app
 * opens later by itself must not grow out of a button nobody pressed.
 */
function growFrom(popup: HTMLElement | null, origin: RefObject<DOMRect | null>): void {
  const from = origin.current;
  if (!popup || !from) return;
  const x = from.left + from.width / 2 - popup.offsetLeft;
  const y = from.top + from.height / 2 - popup.offsetTop;
  popup.style.transformOrigin = `${Math.round(x)}px ${Math.round(y)}px`;
  origin.current = null;
}

/** The question and what will happen. */
function AlertDialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="alert-dialog-header" className={cn('grid gap-1.5 px-6 pt-5 pb-5', className)} {...props} />;
}

export interface AlertDialogTitleProps extends Omit<AlertDialogPrimitive.Title.Props, 'className'> {
  className?: string;
}

/** The question itself, naming the thing: “Delete invoice 1042?” */
function AlertDialogTitle({ className, ...props }: AlertDialogTitleProps) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn('text-lg leading-7 font-semibold tracking-tight text-balance wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface AlertDialogDescriptionProps extends Omit<AlertDialogPrimitive.Description.Props, 'className'> {
  className?: string;
}

/** What happens next, and whether it can be undone. Read out when the dialog opens. */
function AlertDialogDescription({ className, ...props }: AlertDialogDescriptionProps) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn('text-sm leading-5 text-pretty text-muted-foreground wrap-anywhere', className)}
      {...props}
    />
  );
}

/** The two answers, cut off from the question. The action goes last. */
function AlertDialogFooter({ className, children, ...props }: ComponentProps<'div'>) {
  const { failed } = useAlertDialog();
  const labels = useLabels('alert-dialog', defaultLabels);
  return (
    <>
      <div className="sn-slice" />
      <div
        data-slot="alert-dialog-footer"
        className={cn('flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:flex-wrap sm:justify-end', className)}
        {...props}
      >
        {children}
        {failed ? (
          <p
            role="alert"
            data-slot="alert-dialog-error"
            className="text-sm text-destructive-ink transition-[opacity,translate] duration-200 sm:-order-1 sm:me-auto sm:self-center motion-reduce:transition-[opacity] starting:translate-y-1 starting:opacity-0"
          >
            {labels.failed}
          </p>
        ) : null}
      </div>
    </>
  );
}

export interface AlertDialogCancelProps extends Omit<ButtonProps, 'loading' | 'loadingText'> {}

/** The safe way out. It has focus when the dialog opens. */
function AlertDialogCancel({ variant = 'secondary', className, children, ref, disabled, ...props }: AlertDialogCancelProps) {
  const { pending, cancel } = useAlertDialog();
  const labels = useLabels('alert-dialog', defaultLabels);
  return (
    <AlertDialogPrimitive.Close
      data-slot="alert-dialog-cancel"
      disabled={disabled || pending}
      render={
        <Button
          variant={variant}
          className={className}
          focusableWhenDisabled={pending}
          {...props}
          ref={mergeRefs(cancel, ref)}
        />
      }
    >
      {children ?? labels.cancel}
    </AlertDialogPrimitive.Close>
  );
}

export interface AlertDialogActionProps extends Omit<ButtonProps, 'onClick'> {
  /**
   * Does the thing. Return a promise and the dialog stays open with a loading
   * button until it settles. It closes when it resolves and stays when it
   * rejects. Call `event.preventDefault()` to keep it open yourself.
   */
  onClick?: (event: ReactMouseEvent<HTMLButtonElement>) => unknown;
  /** Called when the promise from `onClick` rejects. A short message shows either way. */
  onFailure?: (error: unknown) => void;
}

const isThenable = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === 'function';

/** The button that goes through with it. Use `variant="destructive"` when something is lost. */
function AlertDialogAction({ onClick, onFailure, loading, disabled, focusableWhenDisabled, ...props }: AlertDialogActionProps) {
  const { pending, setPending, setFailed, close, popup, run } = useAlertDialog();
  // Whether the work that is running was started here. Another action only waits.
  const [mine, setMine] = useState(false);
  return (
    <Button
      data-slot="alert-dialog-action"
      loading={loading || (pending && mine)}
      disabled={disabled || (pending && !mine)}
      focusableWhenDisabled={focusableWhenDisabled || pending}
      {...props}
      onClick={(event) => {
        const result = onClick?.(event);
        if (!isThenable(result)) {
          if (!event.defaultPrevented) close();
          return;
        }
        setMine(true);
        setPending(true);
        setFailed(false);
        const asked = run.current;
        result.then(
          () => {
            // Closed in the meantime: there may be a new question open by now.
            if (run.current !== asked) return;
            setMine(false);
            setPending(false);
            close();
          },
          (error: unknown) => {
            if (run.current !== asked) {
              onFailure?.(error);
              return;
            }
            setMine(false);
            setPending(false);
            setFailed(true);
            // A shake of the head: it did not happen.
            if (popup.current) {
              motion(popup.current, { translate: ['0 0', '-10px 0', '8px 0', '-4px 0', '0 0'] }, { duration: 320 });
            }
            onFailure?.(error);
          },
        );
      }}
    />
  );
}

export interface ConfirmOptions {
  /** The question, naming the thing: “Delete invoice 1042?” */
  title: ReactNode;
  /** What happens next, and whether it can be undone. */
  description?: ReactNode;
  /** The label of the button that does it, such as “Delete invoice”. */
  action: ReactNode;
  /**
   * The label of the safe button.
   * @default 'Cancel'
   */
  cancel?: ReactNode;
  /**
   * `destructive` when something is lost.
   * @default 'default'
   */
  variant?: 'default' | 'destructive';
  /**
   * The work itself. Return a promise to keep the dialog open while it runs. If
   * it rejects, the dialog stays so the person can try again or cancel.
   */
  onConfirm?: () => unknown;
}

interface ConfirmRequest extends ConfirmOptions {
  id: number;
  /** Where the control that asked was, so the window can grow out of it. */
  from: RefObject<DOMRect | null>;
  resolve: (confirmed: boolean) => void;
}

let requests: readonly ConfirmRequest[] = [];
let nextId = 0;
const hosts = new Set<() => void>();

const subscribe = (listener: () => void): (() => void) => {
  hosts.add(listener);
  return () => {
    hosts.delete(listener);
    hosts.forEach((host) => host());
    // With nobody left to ask, every waiting question is answered no. A moment
    // later, because StrictMode subscribes again at once.
    queueMicrotask(() => {
      if (!hosts.size) for (const request of requests) answer(request.id, false);
    });
  };
};

function publish(next: readonly ConfirmRequest[]): void {
  requests = next;
  hosts.forEach((host) => host());
}

function answer(id: number, confirmed: boolean): void {
  const request = requests.find((item) => item.id === id);
  if (!request) return;
  publish(requests.filter((item) => item !== request));
  request.resolve(confirmed);
}

/**
 * Asks a yes or no question from anywhere and resolves with the answer. It needs
 * one `<ConfirmProvider>` on the page. Questions asked at the same time wait
 * their turn.
 */
function confirm(options: ConfirmOptions): Promise<boolean> {
  return new Promise((resolve) => {
    nextId += 1;
    const asker = typeof document === 'undefined' ? null : document.activeElement;
    const from = { current: asker && asker !== document.body ? asker.getBoundingClientRect() : null };
    publish([...requests, { ...options, id: nextId, from, resolve }]);
  });
}

export interface ConfirmProviderProps {
  /** Your app. It can also sit beside it with no children. */
  children?: ReactNode;
}

/** Shows the questions asked with `confirm()`. Put one near the root of your app. */
function ConfirmProvider({ children }: ConfirmProviderProps) {
  const [host] = useState(() => ({ listener: undefined as (() => void) | undefined }));
  const listen = useMemo(
    () => (listener: () => void) => {
      host.listener = listener;
      return subscribe(listener);
    },
    [host],
  );
  // With two providers on a page only the first one asks.
  const current = useSyncExternalStore(
    listen,
    () => (hosts.values().next().value === host.listener ? (requests[0] ?? null) : null),
    () => null,
  );
  // One question at a time: the window closes fully before the next one opens,
  // so focus starts on the safe choice again and a second Enter confirms nothing.
  const [shown, setShown] = useState<ConfirmRequest | null>(null);
  if (current && !shown) setShown(current);

  return (
    <>
      {children}
      <AlertDialog
        open={shown !== null && shown === current}
        onOpenChange={(open) => {
          if (!open && shown) answer(shown.id, false);
        }}
        onOpenChangeComplete={(open) => {
          if (!open) setShown(null);
        }}
      >
        {shown ? (
          <AlertDialogContent ref={(popup: HTMLDivElement | null) => growFrom(popup, { ...shown.from })}>
            <AlertDialogHeader>
              <AlertDialogTitle>{shown.title}</AlertDialogTitle>
              {shown.description ? <AlertDialogDescription>{shown.description}</AlertDialogDescription> : null}
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{shown.cancel}</AlertDialogCancel>
              <AlertDialogAction
                variant={shown.variant === 'destructive' ? 'destructive' : 'default'}
                onClick={() => {
                  const result = shown.onConfirm?.();
                  if (isThenable(result)) return result.then(() => answer(shown.id, true));
                  answer(shown.id, true);
                  return undefined;
                }}
              >
                {shown.action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        ) : null}
      </AlertDialog>
    </>
  );
}

const createAlertDialogHandle = AlertDialogPrimitive.createHandle;

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  confirm,
  ConfirmProvider,
  createAlertDialogHandle,
};
