'use client';

import { Tooltip as TooltipPrimitive } from '@base-ui/react/tooltip';
import { createContext, isValidElement, use, useId, useMemo, useState, type ReactNode, type Ref } from 'react';
import { motion, prefersReducedMotion, spring } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Kbd } from '../kbd/kbd.tsx';

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
  content: Node | undefined;
  at: number;
}

// Each tooltip is its own popup, so that the parts stay as simple as shadcn's.
// Remembering where the last one was lets the next one start there, and the two
// read as one label sliding along the toolbar.
let shown: HTMLElement | undefined;
let left: Place | undefined;

function placeOf(popup: HTMLElement): Place {
  const box = popup.getBoundingClientRect();
  return {
    x: box.left + box.width / 2,
    y: box.top + box.height / 2,
    width: popup.offsetWidth,
    height: popup.offsetHeight,
    content: popup.querySelector('[data-tooltip-text]')?.cloneNode(true),
    at: performance.now(),
  };
}

/** Moves the new popup in from where the old one was, taking its new size on the way. */
function glide(popup: HTMLElement, from: Place): void {
  const positioner = popup.parentElement;
  const text = popup.querySelector<HTMLElement>('[data-tooltip-text]');
  if (!popup.isConnected || !positioner || !text || prefersReducedMotion() || typeof popup.animate !== 'function') return;
  const to = placeOf(popup);
  // Too far to read as the same label: another toolbar.
  if (Math.hypot(to.x - from.x, to.y - from.y) > 480) return;

  const rtl = getComputedStyle(popup).direction === 'rtl';
  const edge = (place: Place): number => place.x + ((rtl ? 1 : -1) * place.width) / 2;
  // The box around it must hold still while the label changes width, or it
  // would be centred again on every frame.
  positioner.style.width = `${to.width}px`;
  positioner.style.height = `${to.height}px`;
  text.style.width = `${text.offsetWidth + 1}px`; // rounded down, it would wrap
  // Or the narrow box it starts in would wrap it.
  text.style.maxWidth = 'none';

  const travel = popup.animate(
    [
      {
        translate: `${edge(from) - edge(to)}px ${from.y - from.height / 2 - (to.y - to.height / 2)}px`,
        width: `${from.width}px`,
        height: `${from.height}px`,
      },
      { translate: '0px 0px', width: `${to.width}px`, height: `${to.height}px` },
    ],
    spring('move'),
  );
  const rest = (): void => {
    positioner.style.width = '';
    positioner.style.height = '';
    text.style.width = '';
    text.style.maxWidth = '';
  };
  travel.finished.then(rest, rest);

  motion(text, { opacity: [0, 1], filter: ['blur(2px)', 'blur(0px)'] }, { duration: 180 });
  if (from.content instanceof HTMLElement) {
    const old = from.content;
    old.setAttribute('aria-hidden', 'true');
    old.setAttribute('data-ghost', '');
    old.removeAttribute('data-tooltip-text');
    old.style.cssText = `position:absolute;inset-inline-start:0.625rem;inset-block-start:0.375rem;width:${from.width}px;max-width:none`;
    popup.append(old);
    const fade = motion(old, { opacity: [1, 0], filter: ['blur(0px)', 'blur(2px)'] }, { duration: 110, fill: 'forwards' });
    if (fade) fade.finished.then(() => old.remove(), () => old.remove());
    else old.remove();
  }
}

// Where each popup came from. React can attach the same one again, in StrictMode
// or when the caller's ref changes, and it must not take itself for the last one.
const origins = new WeakMap<HTMLElement, { from: Place | undefined; glided: boolean }>();

/** Runs when a popup appears, and hands its place on when it goes. */
function follow(popup: HTMLElement): () => void {
  const origin = origins.get(popup) ?? {
    from: shown?.isConnected ? placeOf(shown) : left && performance.now() - left.at < 300 ? left : undefined,
    glided: false,
  };
  origins.set(popup, origin);
  const older = shown?.isConnected ? shown : undefined;
  if (older?.parentElement) older.parentElement.style.visibility = 'hidden';
  shown = popup;
  // Wait until the popup has been put next to its trigger. Focus shows it at once.
  const { from, glided } = origin;
  const frame =
    from && !glided
      ? requestAnimationFrame(() => {
          origin.glided = true;
          if (popup.dataset.instant !== 'focus') glide(popup, from);
        })
      : 0;
  return () => {
    cancelAnimationFrame(frame);
    if (shown !== popup) return;
    left = placeOf(popup);
    // One held open by focus comes back when the one under the pointer leaves.
    const back = older?.isConnected && older.hasAttribute('data-open') ? older : undefined;
    if (back?.parentElement) back.parentElement.style.visibility = '';
    shown = back;
  };
}

/** Runs `appear` once per popup, and still hands the node to the caller’s ref. */
function usePopupRef(ref: Ref<HTMLDivElement> | undefined, appear: (popup: HTMLElement) => () => void) {
  return useMemo(() => mergeRefs((popup: HTMLDivElement | null) => (popup ? appear(popup) : undefined), ref), [ref, appear]);
}

interface TooltipState {
  id: string;
  open: boolean;
}

const TooltipContext = createContext<TooltipState>({ id: '', open: false });

export interface TooltipProviderProps extends TooltipPrimitive.Provider.Props {}

/**
 * Makes tooltips act as a group: the first one waits, and after that the next
 * ones show at once and glide over. Put one around a toolbar or your whole app.
 */
function TooltipProvider({ delay = 400, ...props }: TooltipProviderProps) {
  return <TooltipPrimitive.Provider delay={delay} {...props} />;
}

/** One tooltip. Holds its open state. */
function Tooltip<Payload>({ open, defaultOpen = false, onOpenChange, ...props }: TooltipPrimitive.Root.Props<Payload>) {
  const id = useId();
  const [own, setOwn] = useState(defaultOpen);
  return (
    <TooltipContext value={{ id, open: open ?? own }}>
      <TooltipPrimitive.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={(next, details) => {
          onOpenChange?.(next, details);
          if (!details.isCanceled) setOwn(next);
        }}
        {...props}
      />
    </TooltipContext>
  );
}

export interface TooltipTriggerProps extends Omit<TooltipPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/** What the tooltip is about. Give it your own button with `render`. */
function TooltipTrigger({ className, render, ...props }: TooltipTriggerProps) {
  const { id, open } = use(TooltipContext);
  // A button already named by `aria-label` would be read the same words twice.
  const named =
    'aria-label' in props ||
    (isValidElement<{ 'aria-label'?: string }>(render) && render.props['aria-label'] !== undefined);
  return (
    <TooltipPrimitive.Trigger
      data-slot="tooltip-trigger"
      aria-describedby={open && !named ? id : undefined}
      className={className}
      render={render}
      {...props}
    />
  );
}

export interface TooltipContentProps
  extends
    Omit<TooltipPrimitive.Popup.Props, 'className'>,
    Pick<TooltipPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> {
  /** Shows the keys beside the text, such as `mod+b`. Wire them up yourself with `useHotkey`. */
  shortcut?: string;
  className?: string;
  children?: ReactNode;
}

/** The label. Keep it to a few words, and never make it the only way to learn something. */
function TooltipContent({
  align = 'center',
  alignOffset,
  side = 'top',
  sideOffset = 6,
  shortcut,
  className,
  children,
  ref,
  ...props
}: TooltipContentProps) {
  const { id } = use(TooltipContext);
  // The same function every render: a new one would read as a new tooltip and
  // play the glide again each time the label changes.
  const attach = usePopupRef(ref, follow);
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className="z-50"
      >
        <TooltipPrimitive.Popup
          id={id}
          role="tooltip"
          data-slot="tooltip-content"
          className={cn(
            'sn-pop relative max-w-[min(16rem,var(--available-width))] overflow-hidden rounded-md border border-transparent bg-foreground px-2.5 py-1.5 text-xs leading-4 text-background shadow-md',
            className,
          )}
          {...props}
          ref={attach}
        >
          <span data-tooltip-text="" className="flex w-max max-w-full items-center gap-2 wrap-anywhere">
            {children}
            {shortcut ? (
              <Kbd
                keys={shortcut}
                className="shrink-0 *:h-4.5 *:min-w-4.5 *:bg-[color-mix(in_oklab,var(--color-foreground),var(--color-background)_18%)] *:px-1 *:text-background"
              />
            ) : null}
          </span>
        </TooltipPrimitive.Popup>
      </TooltipPrimitive.Positioner>
    </TooltipPrimitive.Portal>
  );
}

export { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger };
