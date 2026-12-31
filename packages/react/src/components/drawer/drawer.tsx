'use client';

import { Drawer as DrawerPrimitive } from '@base-ui/react/drawer';
import { XIcon } from 'lucide-react';
import { createContext, use, useMemo, useSyncExternalStore, type ComponentProps, type KeyboardEvent } from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useDirection, useLabels } from '../locale-provider/locale-provider.tsx';

export type DrawerSide = 'bottom' | 'top' | 'inline-start' | 'inline-end';

type SnapPoint = number | string;

type SnapDetails = Parameters<NonNullable<DrawerPrimitive.Root.Props['onSnapPointChange']>>[1];

/** What `onSnapPointChange` gets when the grab bar, not a swipe, moved the drawer. */
function barDetails(event: Event): SnapDetails {
  const details = {
    reason: 'none',
    event,
    trigger: undefined,
    isCanceled: false,
    isPropagationAllowed: false,
    cancel: () => {
      details.isCanceled = true;
    },
    allowPropagation: () => {
      details.isPropagationAllowed = true;
    },
  };
  return details as unknown as SnapDetails;
}

const defaultLabels = { close: 'Close', resize: 'Change drawer height' };

interface DrawerState {
  side: DrawerSide;
  modal: boolean;
  snapPoints: SnapPoint[] | undefined;
  snapPoint: SnapPoint | null;
  setSnapPoint: (point: SnapPoint | null, event: Event) => void;
}

const DrawerContext = createContext<DrawerState>({
  side: 'bottom',
  modal: true,
  snapPoints: undefined,
  snapPoint: null,
  setSnapPoint: () => {},
});

/** Watches the page direction, for apps that set `dir` without a `LocaleProvider`. */
const watchDirection = (onChange: () => void): (() => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  return () => observer.disconnect();
};

function useRightToLeft(): boolean {
  const provided = useDirection() === 'rtl';
  const page = useSyncExternalStore(
    watchDirection,
    () => document.documentElement.dir === 'rtl',
    () => false,
  );
  return provided || page;
}

export interface DrawerProps<Payload = unknown> extends Omit<DrawerPrimitive.Root.Props<Payload>, 'swipeDirection'> {
  /**
   * The edge it comes from, and the direction you swipe to put it away. The
   * inline sides follow the reading direction.
   * @default 'bottom'
   */
  side?: DrawerSide;
}

/**
 * Holds the open state. Pass `open` and `onOpenChange` to control it yourself,
 * and `snapPoints` to give a bottom drawer preset heights.
 */
function Drawer<Payload>({
  side = 'bottom',
  modal = true,
  snapPoints,
  snapPoint,
  defaultSnapPoint,
  onSnapPointChange,
  disablePointerDismissal,
  ...props
}: DrawerProps<Payload>) {
  const rtl = useRightToLeft();
  const [current, setCurrent] = useControllableState<SnapPoint | null>({
    value: snapPoint,
    defaultValue: defaultSnapPoint ?? snapPoints?.[0] ?? null,
  });
  const state = useMemo<DrawerState>(
    () => ({
      side,
      modal: modal === true,
      snapPoints,
      snapPoint: current,
      setSnapPoint: (point, event) => {
        if (point === current) return;
        const details = barDetails(event);
        onSnapPointChange?.(point, details);
        if (!details.isCanceled) setCurrent(point);
      },
    }),
    [side, modal, snapPoints, current, setCurrent, onSnapPointChange],
  );

  const end = rtl ? 'left' : 'right';
  const start = rtl ? 'right' : 'left';
  const swipeDirection = ({ bottom: 'down', top: 'up', 'inline-end': end, 'inline-start': start } as const)[side];

  return (
    <DrawerContext value={state}>
      <DrawerPrimitive.Root
        swipeDirection={swipeDirection}
        modal={modal}
        // A panel you work beside must not vanish on the first click in the page.
        disablePointerDismissal={disablePointerDismissal ?? modal === false}
        snapPoints={snapPoints}
        snapPoint={snapPoints ? current : undefined}
        // Closing goes back to this height, so Base UI has to know it too.
        defaultSnapPoint={defaultSnapPoint}
        onSnapPointChange={(point, details) => {
          onSnapPointChange?.(point, details);
          if (!details.isCanceled) setCurrent(point);
        }}
        {...props}
      />
    </DrawerContext>
  );
}

export interface DrawerTriggerProps extends Omit<DrawerPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** Opens the drawer. Give it your own button with `render`. */
function DrawerTrigger({ className, ...props }: DrawerTriggerProps) {
  return <DrawerPrimitive.Trigger data-slot="drawer-trigger" className={className} {...props} />;
}

export interface DrawerContentProps extends Omit<DrawerPrimitive.Popup.Props, 'className'> {
  /**
   * Shows a close button in the corner, for people who cannot or do not swipe.
   * Turn it off only when the footer has a button that closes the drawer.
   * @default true
   */
  showClose?: boolean;
  /**
   * Shows the grab bar. It is on for bottom and top drawers.
   */
  showHandle?: boolean;
  className?: string;
}

const viewportStyles: Record<DrawerSide, string> = {
  bottom: 'items-end justify-center pt-12',
  top: 'items-start justify-center pb-12',
  'inline-end': 'items-stretch justify-end',
  'inline-start': 'items-stretch justify-start',
};

const popupStyles: Record<DrawerSide, string> = {
  bottom: 'max-h-full w-full pb-[env(safe-area-inset-bottom)] sm:max-w-xl',
  top: 'max-h-full w-full pt-[env(safe-area-inset-top)] sm:max-w-xl',
  'inline-end': 'h-full w-[min(26rem,calc(100%-3rem))]',
  'inline-start': 'h-full w-[min(26rem,calc(100%-3rem))]',
};

/**
 * The panel itself, with the dimmed page behind it. Put rows you can press in a
 * `DrawerBody`: straight in here, the swipe takes a press on anything that is
 * not a button or a field.
 */
function DrawerContent({ showClose = true, showHandle, className, children, ...props }: DrawerContentProps) {
  const labels = useLabels('drawer', defaultLabels);
  const { side, modal, snapPoints } = use(DrawerContext);
  const vertical = side === 'bottom' || side === 'top';
  const handle = showHandle ?? vertical;

  const panel = (
    <DrawerPrimitive.Portal>
      {modal ? <DrawerPrimitive.Backdrop data-slot="drawer-backdrop" className="snitt-drawer-backdrop fixed inset-0 z-50" /> : null}
      <DrawerPrimitive.Viewport
        data-slot="drawer-viewport"
        className={cn(
          'fixed inset-0 z-50 flex h-dvh overflow-clip pb-[var(--drawer-keyboard-inset,0px)]',
          viewportStyles[side],
          !modal && 'pointer-events-none',
        )}
      >
        <DrawerPrimitive.Popup
          data-slot="drawer-content"
          data-side={side}
          className={cn(
            'snitt-drawer sn-window pointer-events-auto relative flex min-h-0 flex-col border border-transparent bg-popover text-sm text-popover-foreground shadow-xl outline-none', // lint-ok: outline - focus lands on the panel only when it holds nothing to focus
            popupStyles[side],
            snapPoints && side === 'bottom' && 'h-full! max-h-full',
            className,
          )}
          {...props}
        >
          {handle && side !== 'top' ? <DrawerHandle /> : null}
          {children}
          {handle && side === 'top' ? <DrawerHandle /> : null}
          {showClose ? (
            <DrawerPrimitive.Close
              data-slot="drawer-close"
              aria-label={labels.close}
              className={cn(
                buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
                // Level with the title, which sits lower when the grab bar is above it.
                handle && side !== 'top' ? 'top-7.5' : 'top-4.5',
                'absolute inset-e-3 sn-target',
              )}
            >
              <XIcon aria-hidden="true" />
            </DrawerPrimitive.Close>
          ) : null}
        </DrawerPrimitive.Popup>
      </DrawerPrimitive.Viewport>
    </DrawerPrimitive.Portal>
  );

  // Keeps the focused field above the software keyboard of a phone.
  return side === 'bottom' ? <DrawerPrimitive.VirtualKeyboardProvider>{panel}</DrawerPrimitive.VirtualKeyboardProvider> : panel;
}

const barStyles =
  'h-1.25 w-9 rounded-full bg-input transition-[scale,background-color] duration-200 group-active/handle:scale-x-150 group-active/handle:bg-foreground motion-reduce:transition-[background-color]';

/**
 * The grab bar. With snap points it is also a button that moves to the next
 * height, so nobody has to drag.
 */
function DrawerHandle({ className, onClick, onKeyDown, ...props }: ComponentProps<'button'>) {
  const labels = useLabels('drawer', defaultLabels);
  const { snapPoints, snapPoint, setSnapPoint } = use(DrawerContext);
  const box = 'group/handle flex h-6 w-full shrink-0 touch-none items-center justify-center';

  if (!snapPoints) {
    return (
      <div data-slot="drawer-handle" aria-hidden="true" className={cn(box, 'cursor-grab', className)}>
        <span className={barStyles} />
      </div>
    );
  }

  const index = Math.max(0, snapPoints.indexOf(snapPoint ?? (snapPoints[0] as SnapPoint)));
  const go = (next: number, event: Event): void => setSnapPoint(snapPoints[next] ?? snapPoint, event);

  return (
    <button
      type="button"
      data-slot="drawer-handle"
      aria-label={labels.resize}
      className={cn(box, 'sn-focus-inset relative mx-auto w-24 cursor-grab rounded-lg sn-target', className)}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) go((index + 1) % snapPoints.length, event.nativeEvent);
      }}
      onKeyDown={(event: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(event);
        if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
        event.preventDefault();
        // Snap points are listed from the lowest to the highest.
        const next = index + (event.key === 'ArrowUp' ? 1 : -1);
        go(Math.min(snapPoints.length - 1, Math.max(0, next)), event.nativeEvent);
      }}
      {...props}
    >
      <span className={barStyles} />
    </button>
  );
}

/** Title and description. Stays put while the body scrolls, and can be dragged. */
function DrawerHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="drawer-header"
      className={cn('grid shrink-0 gap-1.5 px-6 pt-2 pe-14 pb-3 first:pt-5', className)}
      {...props}
    />
  );
}

export interface DrawerTitleProps extends Omit<DrawerPrimitive.Title.Props, 'className'> {
  className?: string;
}

/** Names the drawer. Every drawer needs one, even if you hide it with `sr-only`. */
function DrawerTitle({ className, ...props }: DrawerTitleProps) {
  return (
    <DrawerPrimitive.Title
      data-slot="drawer-title"
      className={cn('text-lg leading-7 font-semibold tracking-tight text-balance wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface DrawerDescriptionProps extends Omit<DrawerPrimitive.Description.Props, 'className'> {
  className?: string;
}

/** A sentence on what this is about. Read out when the drawer opens. */
function DrawerDescription({ className, ...props }: DrawerDescriptionProps) {
  return (
    <DrawerPrimitive.Description
      data-slot="drawer-description"
      className={cn('text-sm leading-5 text-pretty text-muted-foreground wrap-anywhere', className)}
      {...props}
    />
  );
}

export interface DrawerBodyProps extends Omit<DrawerPrimitive.Content.Props, 'className'> {
  className?: string;
}

/**
 * The part that scrolls. Text in it can be selected with a mouse without moving
 * the drawer.
 */
function DrawerBody({ className, ...props }: DrawerBodyProps) {
  const { snapPoints } = use(DrawerContext);
  return (
    <DrawerPrimitive.Content
      data-slot="drawer-body"
      className={cn(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-3 last:pb-6',
        // At a low snap point part of the panel is off screen. This lets it scroll into view.
        snapPoints && 'last:pb-[calc(1.5rem+var(--drawer-snap-point-offset,0px))]',
        className,
      )}
      {...props}
    />
  );
}

/** The actions, cut off from the content above. The main one goes last. */
function DrawerFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <>
      <div className="sn-slice mt-auto" />
      <div
        data-slot="drawer-footer"
        className={cn('flex shrink-0 flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end', className)}
        {...props}
      />
    </>
  );
}

export interface DrawerCloseProps extends Omit<DrawerPrimitive.Close.Props, 'className'> {
  className?: string;
}

/** Closes the drawer. Give it your own button with `render`. */
function DrawerClose({ className, ...props }: DrawerCloseProps) {
  return <DrawerPrimitive.Close data-slot="drawer-close" className={className} {...props} />;
}

/** A drawer from the side, under the name many people know it by. */
function Sheet<Payload>(props: DrawerProps<Payload>) {
  return <Drawer side="inline-end" {...props} />;
}

export const SheetTrigger = DrawerTrigger;
export const SheetContent = DrawerContent;
export const SheetHeader = DrawerHeader;
export const SheetTitle = DrawerTitle;
export const SheetDescription = DrawerDescription;
export const SheetBody = DrawerBody;
export const SheetFooter = DrawerFooter;
export const SheetClose = DrawerClose;

const createDrawerHandle = DrawerPrimitive.createHandle;

export {
  createDrawerHandle,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Sheet,
};
