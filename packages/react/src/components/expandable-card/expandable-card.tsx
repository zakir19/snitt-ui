'use client';

import { Dialog as DialogPrimitive } from '@base-ui/react/dialog';
import { XIcon } from 'lucide-react';
import {
  createContext,
  use,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';
import { fly } from './flight.ts';

const defaultLabels = { close: 'Close' };

interface CardState {
  open: boolean;
  card: RefObject<HTMLDivElement | null>;
  titleId: string;
}

const CardContext = createContext<CardState | null>(null);
/** True for the parts inside the window, false for those on the card. */
const WindowContext = createContext(false);

function useCard(): CardState {
  const state = use(CardContext);
  if (!state) throw new Error('ExpandableCard parts must be inside <ExpandableCard>.');
  return state;
}

export interface ExpandableCardProps extends Omit<DialogPrimitive.Root.Props, 'onOpenChange' | 'children'> {
  /** Called when the card opens and closes. */
  onOpenChange?: (open: boolean) => void;
  /** An `ExpandableCardTrigger` and an `ExpandableCardContent`. */
  children: ReactNode;
}

/** A card that becomes a window. Pass `open` and `onOpenChange` to control it yourself. */
function ExpandableCard({ open: openProp, defaultOpen = false, onOpenChange, children, ...props }: ExpandableCardProps) {
  const [open, setOpen] = useControllableState({ value: openProp, defaultValue: defaultOpen, onChange: onOpenChange });
  const card = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const state = useMemo(() => ({ open, card, titleId }), [open, titleId]);
  return (
    <CardContext value={state}>
      <DialogPrimitive.Root open={open} onOpenChange={(next) => setOpen(next)} {...props}>
        {children}
      </DialogPrimitive.Root>
    </CardContext>
  );
}

/**
 * The card on the page. All of it opens the window, so put links and buttons of
 * their own in the content instead.
 */
function ExpandableCardTrigger({ className, children, ...props }: ComponentProps<'div'>) {
  const { card, titleId } = useCard();
  return (
    <div
      ref={card}
      data-slot="expandable-card"
      className={cn(
        'relative flex min-w-0 flex-col overflow-clip rounded-xl border border-transparent bg-card text-start text-sm text-card-foreground [transition:scale_var(--spring-pop)] has-[>[data-slot=expandable-card-trigger]:active]:scale-[0.975] motion-reduce:transition-none motion-reduce:has-[>[data-slot=expandable-card-trigger]:active]:scale-100 forced-colors:border-[CanvasText]',
        className,
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Trigger
        data-slot="expandable-card-trigger"
        aria-labelledby={titleId}
        className="sn-focus-inset absolute inset-0 cursor-pointer rounded-[inherit]"
      />
    </div>
  );
}

/** The picture. It travels from the card into the window. */
function ExpandableCardMedia({ className, ...props }: ComponentProps<'div'>) {
  const inside = use(WindowContext);
  return (
    <div
      data-slot="expandable-card-media"
      className={cn(
        'relative shrink-0 overflow-clip bg-muted [&>img]:size-full [&>img]:object-cover',
        inside ? 'aspect-video' : 'aspect-[4/3]',
        className,
      )}
      {...props}
    />
  );
}

/** Title and description together. */
function ExpandableCardHeader({ className, ...props }: ComponentProps<'div'>) {
  const inside = use(WindowContext);
  return (
    <div
      data-slot="expandable-card-header"
      className={cn('grid justify-items-start gap-1', inside ? 'px-6 pt-5 pb-3' : 'p-4', className)}
      {...props}
    />
  );
}

/** Names the card and the window. It grows on the way in. */
function ExpandableCardTitle({ className, ...props }: ComponentProps<'h3'>) {
  const { titleId } = useCard();
  const inside = use(WindowContext);
  const styles = cn(
    'w-fit max-w-full font-semibold tracking-tight text-balance wrap-anywhere',
    inside ? 'text-2xl leading-8' : 'text-base leading-6',
    className,
  );
  if (inside) return <DialogPrimitive.Title data-slot="expandable-card-title" className={styles} {...props} />;
  return <h3 id={titleId} data-slot="expandable-card-title" className={styles} {...props} />;
}

/** A sentence under the title. */
function ExpandableCardDescription({ className, ...props }: ComponentProps<'p'>) {
  const inside = use(WindowContext);
  const styles = cn('leading-5 text-pretty text-muted-foreground wrap-anywhere', !inside && 'line-clamp-2', className);
  if (inside) {
    return <DialogPrimitive.Description data-slot="expandable-card-description" data-follow="" className={styles} {...props} />;
  }
  return <p data-slot="expandable-card-description" className={styles} {...props} />;
}

/** Everything that is only in the window. */
function ExpandableCardBody({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="expandable-card-body" data-follow="" className={cn('px-6 pb-6 leading-6 text-pretty', className)} {...props} />;
}

export interface ExpandableCardContentProps extends Omit<DialogPrimitive.Popup.Props, 'className'> {
  className?: string;
}

/** Runs the flight for as long as the window is on the page. */
function Flight() {
  const { open, card } = useCard();
  const mark = useRef<HTMLSpanElement>(null);
  const flown = useRef(false);

  useLayoutEffect(() => {
    const popup = mark.current?.parentElement;
    const from = card.current;
    if (!popup || !from) return;
    fly(popup, from, open, !flown.current);
    flown.current = true;
  }, [open, card]);

  // The card is empty while the window is out of it.
  useLayoutEffect(() => {
    const from = card.current;
    if (!from) return;
    from.style.opacity = '0';
    return () => {
      from.style.opacity = '';
    };
  }, [card]);

  return <span ref={mark} hidden />;
}

/** The window the card becomes. */
function ExpandableCardContent({ className, children, ...props }: ExpandableCardContentProps) {
  const labels = useLabels('expandable-card', defaultLabels);
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Backdrop data-slot="expandable-card-backdrop" className="sn-fade fixed inset-0 z-50 bg-overlay" />
      <DialogPrimitive.Viewport
        data-slot="expandable-card-viewport"
        className="fixed inset-0 z-50 flex h-dvh items-center justify-center overflow-clip p-3 sm:p-6"
      >
        <DialogPrimitive.Popup
          data-slot="expandable-card-content"
          className={cn(
            'relative flex max-h-full w-full max-w-xl flex-col overflow-x-clip overflow-y-auto overscroll-contain rounded-2xl border border-transparent bg-card text-start text-sm text-card-foreground shadow-xl outline-none data-ending-style:pointer-events-none motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:data-ending-style:opacity-0 motion-reduce:data-starting-style:opacity-0 forced-colors:border-[CanvasText]', // lint-ok: outline - focus lands on the close button
            className,
          )}
          {...props}
        >
          <WindowContext value={true}>
            {/* It stays in the corner while the content scrolls under it. */}
            <div data-follow="" className="sticky top-0 z-10 flex h-0 justify-end">
              <DialogPrimitive.Close
                data-slot="expandable-card-close"
                aria-label={labels.close}
                className={cn(buttonVariants({ variant: 'secondary', size: 'icon-sm' }), 'me-3 mt-3 rounded-full')}
              >
                <XIcon aria-hidden="true" />
              </DialogPrimitive.Close>
            </div>
            {children}
          </WindowContext>
          <Flight />
        </DialogPrimitive.Popup>
      </DialogPrimitive.Viewport>
    </DialogPrimitive.Portal>
  );
}

export {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardHeader,
  ExpandableCardMedia,
  ExpandableCardTitle,
  ExpandableCardTrigger,
};
