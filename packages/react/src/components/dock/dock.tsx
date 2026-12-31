'use client';

import { Toolbar as ToolbarPrimitive } from '@base-ui/react/toolbar';
import {
  createContext,
  use,
  useEffect,
  useRef,
  type ComponentProps,
  type FocusEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { running: 'Open' };

/** How much wider each cut gets beside the item under the pointer, in pixels. */
const BREATH = 6;

const DockContext = createContext(defaultLabels);

/**
 * Grows the items near `x`, a distance from the start of the dock, and moves
 * the others aside. The sizes at rest are what is measured, so what has grown
 * never feeds back into the next step.
 */
function magnify(dock: HTMLElement, x: number | null, most: number): void {
  const parts = [...dock.querySelectorAll<HTMLElement>(':scope > [data-dock-part]')];
  const sizes = parts.map((part) => {
    const width = part.offsetWidth;
    const item = part.dataset.dockPart === 'item';
    const reach = width * 2.5;
    const distance = x === null ? Infinity : Math.abs(x - (part.offsetLeft + width / 2));
    const near = item && distance < reach ? Math.cos(((Math.PI / 2) * distance) / reach) ** 2 : 0;
    const scale = 1 + (most - 1) * near;
    return { part, item, left: part.offsetLeft, width, distance, scale, extra: (scale - 1) * width + (most > 1 ? BREATH * near : 0) };
  });
  // What is under the pointer stays under the pointer while everything grows.
  const held = x === null ? 0 : sizes.reduce((sum, { left, width, extra }) => sum + extra * Math.min(1, Math.max(0, (x - left) / width)), 0);
  const nearest = sizes.reduce((best, size) => (size.item && size.distance < (best?.distance ?? Infinity) ? size : best), undefined as (typeof sizes)[number] | undefined);
  let before = 0;
  for (const size of sizes) {
    const { part, item, scale, extra } = size;
    const shift = before + extra / 2 - held;
    before += extra;
    part.style.translate = x === null ? '' : `${shift.toFixed(2)}px 0`;
    part.toggleAttribute('data-near', size === nearest);
    if (!item) continue;
    part.style.setProperty('--dock-scale', scale.toFixed(3));
    const label = part.querySelector<HTMLElement>('[data-slot="dock-label"]');
    // The label rides on top of the item without growing with it.
    if (label) label.style.translate = x === null ? '' : `0 ${((1 - scale) * part.offsetHeight).toFixed(2)}px`;
  }
}

export interface DockProps extends Omit<ToolbarPrimitive.Root.Props, 'className' | 'orientation'> {
  /**
   * How large the item under the pointer grows. `1` keeps every item still.
   * @default 1.5
   */
  magnification?: number;
  className?: string;
}

/** A row of apps that grow toward the pointer. Name it with `aria-label`. */
function Dock({ magnification = 1.5, className, children, ref, onPointerMove, onPointerLeave, onFocus, onBlur, ...props }: DockProps) {
  const labels = useLabels('dock', defaultLabels);
  const root = useRef<HTMLDivElement>(null);
  const tracking = useRef<number>(undefined);
  useEffect(() => () => window.clearTimeout(tracking.current), []);

  const still = (): boolean => magnification <= 1 || prefersReducedMotion();

  const rest = (): void => {
    const dock = root.current;
    if (!dock) return;
    window.clearTimeout(tracking.current);
    tracking.current = undefined;
    dock.removeAttribute('data-tracking');
    magnify(dock, null, magnification);
  };

  const follow = (event: ReactPointerEvent<HTMLDivElement>): void => {
    const dock = root.current;
    // A finger covers what it touches, so growing under it helps nobody.
    if (!dock || event.pointerType === 'touch' || still()) return;
    dock.removeAttribute('data-instant');
    // The first step springs up. After that the items stay close behind the pointer.
    tracking.current ??= window.setTimeout(() => dock.setAttribute('data-tracking', ''), 140);
    magnify(dock, event.clientX - dock.getBoundingClientRect().left, magnification);
  };

  return (
    <DockContext value={labels}>
      <ToolbarPrimitive.Root
        ref={mergeRefs(root, ref)}
        data-slot="dock"
        className={cn(
          // The padding above is room the pointer can be in while it is over a grown item.
          'group/dock relative mx-auto -mt-6 flex w-fit max-w-full items-end gap-0.5 pt-6 [@media(hover:none)]:w-full [@media(hover:none)]:justify-center',
          className,
        )}
        onPointerMove={(event) => {
          onPointerMove?.(event);
          follow(event);
        }}
        onPointerLeave={(event) => {
          onPointerLeave?.(event);
          rest();
        }}
        onFocus={(event: FocusEvent<HTMLDivElement>) => {
          onFocus?.(event as Parameters<NonNullable<typeof onFocus>>[0]);
          const dock = root.current;
          const item = (event.target as Element).closest<HTMLElement>('[data-dock-part]');
          if (!dock || !item || !event.target.matches(':focus-visible') || still()) return;
          // Keys are answered at once.
          dock.setAttribute('data-instant', '');
          magnify(dock, item.offsetLeft + item.offsetWidth / 2, magnification);
        }}
        onBlur={(event: FocusEvent<HTMLDivElement>) => {
          onBlur?.(event as Parameters<NonNullable<typeof onBlur>>[0]);
          if (!event.currentTarget.contains(event.relatedTarget)) rest();
        }}
        {...props}
      >
        {children}
      </ToolbarPrimitive.Root>
    </DockContext>
  );
}

export interface DockItemProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** The name of the app. It is the accessible name, and it shows above the item. */
  label: string;
  /**
   * Marks the one you are in: it turns to ink and gets `aria-current`.
   * @default false
   */
  isActive?: boolean;
  /**
   * Shows a dot for something that is open.
   * @default false
   */
  isRunning?: boolean;
  /** Makes the item a link. */
  href?: string;
  /** Your router's link, for example `render={<Link to="/orders" />}`. */
  render?: ReactElement;
  /** The icon or picture. */
  children?: ReactNode;
}

/** One app in the dock. */
function DockItem({ label, isActive = false, isRunning = false, href, render, className, children, ...props }: DockItemProps) {
  const labels = use(DockContext);
  const shared = {
    'data-slot': 'dock-item',
    'data-dock-item': '',
    'data-active': isActive ? '' : undefined,
    'aria-label': label,
    'aria-current': isActive ? (href || render ? ('page' as const) : ('true' as const)) : undefined,
    'aria-description': isRunning ? labels.running : undefined,
    className: cn(
      'sn-focus relative flex h-12 w-full origin-bottom cursor-pointer items-center justify-center rounded-cut border border-transparent bg-block text-secondary-foreground select-none',
      '[scale:var(--dock-scale,1)] [transition:scale_var(--spring-move),border-radius_var(--spring-press),background-color_120ms,color_120ms] active:[scale:calc(var(--dock-scale,1)*0.92)]',
      'group-data-tracking/dock:[transition:scale_90ms_ease-out,border-radius_var(--spring-press),background-color_120ms,color_120ms]',
      'group-data-instant/dock:transition-none motion-reduce:active:[scale:1] motion-reduce:[transition:background-color_120ms,color_120ms]',
      // The one the pointer is on comes loose from the block.
      'group-data-near/item:rounded-xl hover:not-data-active:bg-block-hover',
      'data-active:rounded-loose data-active:bg-foreground data-active:text-background forced-colors:data-active:sn-loose',
      'aria-disabled:cursor-not-allowed aria-disabled:opacity-50 disabled:cursor-not-allowed disabled:opacity-50',
      '[@media(hover:none)]:h-14 [@media(hover:none)]:pb-3.5',
      "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5.5",
      className,
    ),
  };
  const content = (
    <>
      {children}
      {isRunning ? (
        <span aria-hidden="true" data-slot="dock-dot" className="absolute bottom-1 size-1 rounded-full bg-current forced-colors:bg-[CanvasText] [@media(hover:none)]:top-1 [@media(hover:none)]:bottom-auto" />
      ) : null}
    </>
  );

  return (
    <div
      data-dock-part="item"
      data-active={isActive ? '' : undefined}
      className={cn(
        'group/item relative w-12 min-w-8 shrink [@media(hover:none)]:w-16 data-near:z-10',
        'first:*:data-[slot=dock-item]:rounded-s-xl last:*:data-[slot=dock-item]:rounded-e-xl',
        // The block comes apart around the loose one, so its neighbours face it with round corners.
        '[&:has(+[data-near])>[data-dock-item]]:rounded-e-xl [[data-near]+&>[data-slot=dock-item]]:rounded-s-xl',
        '[&:has(+[data-slot=dock-separator])>[data-dock-item]]:rounded-e-xl [[data-slot=dock-separator]+&>[data-slot=dock-item]]:rounded-s-xl',
        '[transition:translate_var(--spring-move)] group-data-tracking/dock:[transition:translate_90ms_ease-out] group-data-instant/dock:transition-none motion-reduce:transition-none',
      )}
    >
      {href || render ? (
        <ToolbarPrimitive.Link href={href} render={render} {...shared} {...(props as ComponentProps<'a'>)}>
          {content}
        </ToolbarPrimitive.Link>
      ) : (
        <ToolbarPrimitive.Button {...shared} {...props}>
          {content}
        </ToolbarPrimitive.Button>
      )}
      <span
        aria-hidden="true"
        data-slot="dock-label"
        className={cn(
          'pointer-events-none absolute inset-x-0 bottom-full mb-2 flex justify-center',
          '[transition:translate_var(--spring-move)] group-data-tracking/dock:[transition:translate_90ms_ease-out] group-data-instant/dock:transition-none',
          '[@media(hover:none)]:bottom-1.5 [@media(hover:none)]:mb-0 [@media(hover:none)]:translate-none! [@media(hover:none)]:px-0',
        )}
      >
        <span
          // A short name cut off in a right-to-left page loses its end, not its start.
          dir="auto"
          className={cn(
            'hidden w-max max-w-40 shrink-0 truncate rounded-md border border-transparent bg-foreground px-2 py-1 text-xs leading-4 font-medium text-background shadow-md',
            '[transition:opacity_120ms,scale_var(--spring-pop),display_120ms_allow-discrete] group-hover/item:block group-has-focus-visible/item:block starting:scale-92 starting:opacity-0 motion-reduce:starting:scale-100',
            // On touch there is no hover, so the name is written on the item.
            '[@media(hover:none)]:block [@media(hover:none)]:w-full [@media(hover:none)]:bg-transparent [@media(hover:none)]:p-0 [@media(hover:none)]:text-center [@media(hover:none)]:text-[0.625rem] [@media(hover:none)]:tracking-tight [@media(hover:none)]:text-secondary-foreground [@media(hover:none)]:shadow-none [@media(hover:none)]:group-data-active/item:text-background [@media(hover:none)]:border-0',
            'forced-colors:[@media(hover:none)]:group-data-active/item:forced-color-adjust-none forced-colors:[@media(hover:none)]:group-data-active/item:text-[HighlightText]',
          )}
        >
          {label}
        </span>
      </span>
    </div>
  );
}

export interface DockSeparatorProps extends Omit<ToolbarPrimitive.Separator.Props, 'className'> {
  className?: string;
}

/** A wider cut between two groups of apps. */
function DockSeparator({ className, ...props }: DockSeparatorProps) {
  return (
    <ToolbarPrimitive.Separator
      data-slot="dock-separator"
      data-dock-part="separator"
      className={cn(
        'h-12 w-1.5 shrink-0 [transition:translate_var(--spring-move)] group-data-tracking/dock:[transition:translate_90ms_ease-out] motion-reduce:transition-none [@media(hover:none)]:h-14',
        className,
      )}
      {...props}
    />
  );
}

export { Dock, DockItem, DockSeparator };
