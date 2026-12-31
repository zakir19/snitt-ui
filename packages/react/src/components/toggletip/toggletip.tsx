'use client';

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { InfoIcon } from 'lucide-react';
import { useEffect, useMemo, type Ref } from 'react';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { buttonVariants } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { info: 'More information' };

/** The text is in place one frame later, also when it comes from a payload. */
function readOut(popup: HTMLElement | null) {
  if (!popup) return;
  const frame = requestAnimationFrame(() => announce(popup.textContent ?? ''));
  return () => cancelAnimationFrame(frame);
}

/** Reads the text out once per appearance, and still hands the node to the caller’s ref. */
function useAnnounced(ref: Ref<HTMLDivElement> | undefined) {
  return useMemo(() => mergeRefs(ref, readOut), [ref]);
}

/** Holds the open state. Pass `open` and `onOpenChange` to control it yourself. */
function Toggletip<Payload>(props: PopoverPrimitive.Root.Props<Payload>) {
  return <PopoverPrimitive.Root {...props} />;
}

export interface ToggletipTriggerProps extends Omit<PopoverPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/**
 * A small info button. Name it after what it explains, such as “About VAT”.
 * While it is open an ink disc stands behind the mark, and the explanation
 * spreads out of it.
 */
function ToggletipTrigger({ className, children, render, ...props }: ToggletipTriggerProps) {
  const labels = useLabels('toggletip', defaultLabels);
  // The live region has to be on the page before the first explanation.
  useEffect(() => {
    prepareAnnouncer();
  }, []);
  return (
    <PopoverPrimitive.Trigger
      data-slot="toggletip-trigger"
      // Base UI says a dialog opens. What opens here is a note that never takes focus.
      aria-haspopup={undefined}
      aria-label={children || render ? undefined : labels.info}
      className={cn(
        !render && [
          buttonVariants({ variant: 'ghost', size: 'icon-xs' }),
          'relative isolate rounded-full align-middle text-muted-foreground sn-target',
          // The disc grows from the middle of the mark, and the mark turns over to the other colour on it.
          'before:absolute before:inset-0 before:-z-1 before:scale-50 before:rounded-full before:bg-foreground before:opacity-0 before:[transition:scale_var(--spring-loose),opacity_80ms] motion-reduce:before:scale-100 motion-reduce:before:[transition:opacity_120ms]',
          'data-popup-open:text-background data-popup-open:before:scale-100 data-popup-open:before:opacity-100 not-aria-disabled:data-popup-open:hover:text-background',
          'forced-colors:before:hidden forced-colors:data-popup-open:border-[Highlight]',
        ],
        className,
      )}
      render={render}
      {...props}
    >
      {children ?? (render ? undefined : <InfoIcon aria-hidden="true" />)}
    </PopoverPrimitive.Trigger>
  );
}

export interface ToggletipContentProps
  extends
    Omit<PopoverPrimitive.Popup.Props, 'className'>,
    Pick<PopoverPrimitive.Positioner.Props, 'align' | 'alignOffset' | 'side' | 'sideOffset'> {
  className?: string;
}

/**
 * The explanation. It is read out when it opens, and focus stays on the button.
 * Text only: for links or controls use Popover.
 */
function ToggletipContent({
  align = 'center',
  alignOffset,
  side = 'top',
  sideOffset = 6,
  className,
  ref,
  ...props
}: ToggletipContentProps) {
  // Stable, so the text is read when it appears and not again on every render.
  const attach = useAnnounced(ref);
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Positioner
        align={align}
        alignOffset={alignOffset}
        side={side}
        sideOffset={sideOffset}
        collisionPadding={8}
        className="z-50 outline-none" // lint-ok: outline - the positioner is never focused
      >
        <PopoverPrimitive.Popup
          data-slot="toggletip-content"
          role="note"
          initialFocus={false}
          className={cn(
            'snitt-toggletip w-max max-w-[min(16rem,var(--available-width))] rounded-xl border border-transparent bg-foreground px-3 py-2 text-sm leading-5 text-pretty text-background shadow-lg outline-none wrap-anywhere', // lint-ok: outline - focus stays on the button
            className,
          )}
          {...props}
          ref={attach}
        />
      </PopoverPrimitive.Positioner>
    </PopoverPrimitive.Portal>
  );
}

export { Toggletip, ToggletipContent, ToggletipTrigger };
