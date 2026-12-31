'use client';

import { Menu as MenuPrimitive } from '@base-ui/react/menu';
import { PlusIcon } from 'lucide-react';
import { createContext, use, useCallback, useMemo, useState, type ReactNode } from 'react';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export type SpeedDialSide = 'top' | 'bottom';

/** Which side the actions really came out on, so the button can cut those corners. */
const SideContext = createContext<{ side: SpeedDialSide; setSide: (side: SpeedDialSide) => void }>({
  side: 'top',
  setSide: () => {},
});

/** Holds the open state. Pass `open` and `onOpenChange` to control it yourself. */
function SpeedDial(props: MenuPrimitive.Root.Props) {
  const [side, setSide] = useState<SpeedDialSide>('top');
  const state = useMemo(() => ({ side, setSide }), [side]);
  return (
    <SideContext value={state}>
      <MenuPrimitive.Root {...props} />
    </SideContext>
  );
}

export interface SpeedDialTriggerProps extends Omit<MenuPrimitive.Trigger.Props, 'className'> {
  className?: string;
}

/**
 * The one button. It needs an `aria-label`. Its plus turns into a close sign
 * while the actions are out, and the corners next to them are cut tight. An
 * icon of your own stays upright.
 */
function SpeedDialTrigger({ className, children, ...props }: SpeedDialTriggerProps) {
  const { side } = use(SideContext);
  return (
    <MenuPrimitive.Trigger
      data-slot="speed-dial-trigger"
      data-dial-side={side}
      className={cn(
        'sn-press sn-focus relative inline-flex size-14 shrink-0 cursor-pointer items-center justify-center rounded-loose border border-transparent bg-primary text-primary-foreground shadow-lg select-none hover:bg-primary-hover data-popup-open:bg-primary-hover',
        'data-popup-open:data-[dial-side=bottom]:rounded-b-[3px] data-popup-open:data-[dial-side=top]:rounded-t-[3px] data-popup-open:rounded-lg',
        'disabled:cursor-not-allowed disabled:opacity-50',
        '[&_svg]:pointer-events-none [&_svg]:size-6',
        className,
      )}
      {...props}
    >
      {children ?? (
        <PlusIcon
          aria-hidden="true"
          className="[transition:rotate_var(--spring-move)] in-data-popup-open:rotate-45 motion-reduce:transition-none"
        />
      )}
    </MenuPrimitive.Trigger>
  );
}

export interface SpeedDialContentProps extends Omit<MenuPrimitive.Popup.Props, 'className'> {
  /**
   * Whether the actions stack above the button or below it.
   * @default 'top'
   */
  side?: SpeedDialSide;
  className?: string;
}

/** The stack of actions. The icons split off the button, then each name is cut off its icon. */
function SpeedDialContent({ side = 'top', className, children, ref, ...props }: SpeedDialContentProps) {
  const { setSide } = use(SideContext);
  // Each row needs to know how far it is from the button: that is how far it
  // travels, and how long it waits.
  const number = useCallback(
    (popup: HTMLDivElement | null) => {
      if (!popup) return;
      // Without room on the side that was asked for, it opens on the other.
      const read = (): void => {
        const actual: SpeedDialSide = (popup.dataset.side ?? side) === 'bottom' ? 'bottom' : 'top';
        setSide(actual);
        const rows = [...popup.children].filter((child): child is HTMLElement => child.matches('[data-slot="speed-dial-item"]'));
        rows.forEach((row, index) => {
          row.style.setProperty('--i', String(actual === 'top' ? rows.length - 1 - index : index));
        });
      };
      read();
      const flips = new MutationObserver(read);
      flips.observe(popup, { attributeFilter: ['data-side'] });
      return () => flips.disconnect();
    },
    [side, setSide],
  );
  const both = useMemo(() => mergeRefs(number, ref), [number, ref]);

  return (
    <MenuPrimitive.Portal>
      <MenuPrimitive.Positioner
        side={side}
        align="end"
        sideOffset={2}
        collisionPadding={8}
        className="z-50 outline-none" // lint-ok: outline - the positioner is never focused, its popup is
      >
        <MenuPrimitive.Popup
          ref={both}
          data-slot="speed-dial-content"
          className={cn(
            'group/dial flex max-h-(--available-height) max-w-(--available-width) flex-col items-end gap-[var(--cut,2px)] outline-none transition-opacity duration-150 data-ending-style:opacity-0 data-instant:transition-none', // lint-ok: outline - the rows show focus
            className,
          )}
          {...props}
        >
          {children}
        </MenuPrimitive.Popup>
      </MenuPrimitive.Positioner>
    </MenuPrimitive.Portal>
  );
}

export interface SpeedDialItemProps extends Omit<MenuPrimitive.Item.Props, 'className'> {
  /** The icon, in the piece that lines up with the button. */
  icon: ReactNode;
  className?: string;
}

const piece =
  'flex h-12 items-center border border-transparent bg-popover text-popover-foreground shadow-md group-data-highlighted/row:bg-foreground group-data-highlighted/row:text-background forced-colors:group-data-highlighted/row:bg-[Highlight] forced-colors:group-data-highlighted/row:text-[HighlightText] forced-colors:group-data-highlighted/row:[forced-color-adjust:none]';

/** One action: its name, and its icon cut off beside it. */
function SpeedDialItem({ icon, className, children, ...props }: SpeedDialItemProps) {
  return (
    <MenuPrimitive.Item
      data-slot="speed-dial-item"
      className={cn(
        'sn-focus group/row relative flex max-w-full shrink-0 cursor-pointer items-center gap-[var(--cut,2px)] rounded-lg text-sm font-medium select-none data-disabled:cursor-not-allowed data-disabled:opacity-50',
        // They split off the button one after another, and go back together.
        '[transition:translate_var(--spring-move)_calc(var(--i,0)*25ms),opacity_60ms_linear_calc(var(--i,0)*25ms)]',
        'group-data-starting-style/dial:opacity-0 group-data-starting-style/dial:group-data-[side=top]/dial:translate-y-[calc((var(--i,0)+1)*100%)] group-data-starting-style/dial:group-data-[side=bottom]/dial:translate-y-[calc((var(--i,0)+1)*-100%)]',
        'group-data-ending-style/dial:opacity-0 group-data-ending-style/dial:[transition:translate_160ms_var(--ease-snap),opacity_130ms] group-data-ending-style/dial:group-data-[side=top]/dial:translate-y-[calc((var(--i,0)+1)*60%)] group-data-ending-style/dial:group-data-[side=bottom]/dial:translate-y-[calc((var(--i,0)+1)*-60%)]',
        'group-data-instant/dial:transition-none motion-reduce:translate-y-0! motion-reduce:[transition:opacity_160ms]',
        className,
      )}
      {...props}
    >
      <span
        className={cn(
          piece,
          'min-w-0 rounded-lg px-3.5 whitespace-nowrap',
          // The name waits until the icons have come apart, so no two names ever cross.
          '[transition:translate_var(--spring-pop)_calc(var(--i,0)*25ms+130ms),opacity_100ms_linear_calc(var(--i,0)*25ms+130ms)]',
          'group-data-starting-style/dial:translate-x-4 group-data-starting-style/dial:opacity-0 rtl:group-data-starting-style/dial:-translate-x-4',
          'group-data-ending-style/dial:translate-x-2 group-data-ending-style/dial:opacity-0 group-data-ending-style/dial:[transition:translate_120ms_var(--ease-snap),opacity_80ms] rtl:group-data-ending-style/dial:-translate-x-2',
          'group-data-instant/dial:transition-none motion-reduce:translate-x-0! motion-reduce:[transition:none]',
        )}
      >
        <span className="truncate">{children}</span>
      </span>
      <span
        aria-hidden="true"
        className={cn(
          piece,
          "w-14 shrink-0 justify-center rounded-[3px] [&_svg:not([class*='size-'])]:size-5",
          // The top of the column has full corners.
          'group-data-[side=top]/dial:group-first/row:rounded-t-lg group-data-[side=bottom]/dial:group-last/row:rounded-b-lg',
        )}
      >
        {icon}
      </span>
    </MenuPrimitive.Item>
  );
}

export { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger };
