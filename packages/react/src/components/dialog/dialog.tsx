'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { cva } from 'class-variance-authority';
import { XIcon } from 'lucide-react';
import { createContext, use, useMemo, useRef, type ComponentProps, type RefObject } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type DialogSize = 'sm' | 'default' | 'lg' | 'xl' | 'full';

const defaultLabels = { close: 'Close' };

const popupVariants = cva(
  [
    'sn-settle sn-window relative flex max-h-full w-full flex-col overflow-hidden border border-transparent bg-popover text-sm text-popover-foreground shadow-xl outline-none', // lint-ok: outline - focus lands on the popup itself only when it holds nothing to focus
    // On a phone it is a sheet at the bottom edge, where thumbs are.
    'max-sm:rounded-t-2xl max-sm:pb-[env(safe-area-inset-bottom)] sm:rounded-2xl',
    // With less motion the sheet fades where it stands, like the window.
    'motion-safe:max-sm:data-ending-style:translate-y-full motion-safe:max-sm:data-ending-style:scale-100 motion-safe:max-sm:data-ending-style:opacity-100 motion-safe:max-sm:data-starting-style:translate-y-full motion-safe:max-sm:data-starting-style:scale-100 motion-safe:max-sm:data-starting-style:opacity-100',
    'data-nested-dialog-open:origin-top! data-nested-dialog-open:scale-[calc(1-0.04*var(--nested-dialogs))]',
  ],
  {
    variants: {
      size: {
        sm: 'sm:max-w-sm',
        default: 'sm:max-w-lg',
        lg: 'sm:max-w-2xl',
        xl: 'sm:max-w-5xl',
        full: 'h-full sm:max-w-none',
      } satisfies Record<DialogSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

/** Where the button that opened the dialog was, so the window can grow out of it. */
const DialogOriginContext = createContext<RefObject<DOMRect | null>>({ current: null });

/** Holds the open state. Pass `open` and `onOpenChange` to control it yourself. */
function Dialog<Payload>({ onOpenChange, ...props }: DialogPrimitive.Root.Props<Payload>) {
  const origin = useRef<DOMRect | null>(null);
  return (
    <DialogOriginContext value={origin}>
      <DialogPrimitive.Root
        onOpenChange={(open, details) => {
          if (open) origin.current = details.trigger?.getBoundingClientRect() ?? null;
          onOpenChange?.(open, details);
        }}
        {...props}
      />
    </DialogOriginContext>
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

export interface DialogTriggerProps extends Omit<DialogPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the dialog. Give it your own button with `render`. */
function DialogTrigger({ className, ...props }: DialogTriggerProps) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" className={className} {...props} />;
}

export interface DialogContentProps extends Omit<DialogPrimitive.Popup.Props, 'className'> {
  /**
   * How wide it may get. It never gets wider than the screen.
   * @default 'default'
   */
  size?: DialogSize;
  /**
   * Shows a close button in the corner. Turn it off only when the footer has a
   * button that closes the dialog.
   * @default true
   */
  showClose?: boolean;
  className?: string;
}

/** The window itself, with the dimmed page behind it. */
function DialogContent({ size, showClose = true, className, children, ref, ...props }: DialogContentProps) {
  const labels = useLabels('dialog', defaultLabels);
  const origin = use(DialogOriginContext);
  // Memoised, so a ref passed in is not let go of and handed over again on every render.
  const popupRef = useMemo(
    () => mergeRefs((popup: HTMLDivElement | null) => growFrom(popup, origin), ref),
    [origin, ref],
  );
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="dialog-backdrop" className="sn-fade fixed inset-0 z-50 bg-overlay" />
      <DialogPrimitive.Viewport
        data-slot="dialog-viewport"
        // Clip, not hidden: a hidden box can still scroll, and moving focus into a
        // sheet that is on its way up would scroll it straight into place.
        className="fixed inset-0 z-50 flex h-dvh items-end justify-center overflow-clip pt-10 sm:items-center sm:p-6"
      >
        <DialogPrimitive.Popup
          data-slot="dialog-content"
          className={cn(popupVariants({ size }), className)}
          {...props}
          ref={popupRef}
        >
          {children}
          {showClose ? (
            <DialogPrimitive.Close
              data-slot="dialog-close"
              aria-label={labels.close}
              className={cn(buttonVariants({ variant: 'ghost', size: 'icon-sm' }), 'absolute inset-e-3 top-3')}
            >
              <XIcon aria-hidden="true" />
            </DialogPrimitive.Close>
          ) : null}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  );
}

/** Title and description. Stays put while the body scrolls. */
function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="dialog-header" className={cn('grid gap-1.5 px-6 pt-5 pb-3 pe-14', className)} {...props} />;
}

export interface DialogTitleProps extends Omit<DialogPrimitive.Title.Props, 'className'> {
  className?: string;
}

/** Names the dialog. Every dialog needs one, even if you hide it with `sr-only`. */
function DialogTitle({ className, ...props }: DialogTitleProps) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn('text-lg leading-7 font-semibold tracking-tight text-balance wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface DialogDescriptionProps extends Omit<DialogPrimitive.Description.Props, 'className'> {
  className?: string;
}

/** One or two sentences on what this is about. Read out when the dialog opens. */
function DialogDescription({ className, ...props }: DialogDescriptionProps) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn('text-sm leading-5 text-pretty text-muted-foreground wrap-anywhere', className)}
      {...props}
    />
  );
}

/** The part that scrolls when the content is taller than the screen. */
function DialogBody({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="dialog-body"
      className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3 last:pb-6', className)}
      {...props}
    />
  );
}

/** The actions, cut off from the content above. The main one goes last. */
function DialogFooter({ className, children, ...props }: ComponentProps<'div'>) {
  return (
    <>
      <div className="sn-slice mt-3" />
      <div
        data-slot="dialog-footer"
        className={cn('flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end', className)}
        {...props}
      >
        {children}
      </div>
    </>
  );
}

export interface DialogCloseProps extends Omit<DialogPrimitive.Close.Props, 'className'> {
  className?: string;
}

/** Closes the dialog. Give it your own button with `render`. */
function DialogClose({ className, ...props }: DialogCloseProps) {
  return <DialogPrimitive.Close data-slot="dialog-close" className={className} {...props} />;
}

const createDialogHandle = DialogPrimitive.createHandle;

export {
  createDialogHandle,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
};
