'use client';

import { Tabs as TabsPrimitive } from '@base-ui/react/tabs';
import { createContext, use, useEffect, useRef, type ComponentProps } from 'react';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';

export type TabsVariant = 'block' | 'line';

const TabsContext = createContext<TabsVariant>('block');
const VerticalContext = createContext(false);

export interface TabsProps extends Omit<TabsPrimitive.Root.Props, 'className'> {
  className?: string;
}

/** Holds the chosen tab. Arrow keys and the pointer move differently, so it notes which was used. */
function Tabs({ orientation = 'horizontal', className, onKeyDownCapture, onPointerDownCapture, ...props }: TabsProps) {
  const vertical = orientation === 'vertical';
  return (
    <VerticalContext value={vertical}>
      <TabsPrimitive.Root
        data-slot="tabs"
        orientation={orientation}
        className={cn('flex min-w-0', vertical ? 'items-start gap-4' : 'flex-col gap-3', className)}
        onKeyDownCapture={(event) => {
          event.currentTarget.dataset.input = 'keyboard';
          onKeyDownCapture?.(event);
        }}
        onPointerDownCapture={(event) => {
          event.currentTarget.dataset.input = 'pointer';
          onPointerDownCapture?.(event);
        }}
        {...props}
      />
    </VerticalContext>
  );
}

/** Keeps the chosen tab in view and fades the edges that hide more of them. */
function useScroller() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ref.current;
    const list = box?.firstElementChild;
    if (!box || !list) return;

    // Clipping is only for a list that does not fit: the rest of the time it
    // would cut off the focus ring of the tabs at the ends.
    const measure = (): void => {
      const { paddingLeft, paddingRight, paddingTop, paddingBottom } = getComputedStyle(box);
      const wide = (list as HTMLElement).offsetWidth > box.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight) + 1;
      const tall = (list as HTMLElement).offsetHeight > box.clientHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) + 1;
      box.toggleAttribute('data-fits', !wide && !tall);
      box.toggleAttribute('data-overflow', wide || tall);
    };

    const fade = (): void => {
      // A list that fits has nothing to fade, whatever its scroll size says.
      const clipped = box.hasAttribute('data-overflow');
      const vertical = list.getAttribute('aria-orientation') === 'vertical';
      const x = clipped && !vertical ? box.scrollWidth - box.clientWidth : 0;
      const y = clipped && vertical ? box.scrollHeight - box.clientHeight : 0;
      // In a right-to-left page scrollLeft runs from minus the overflow up to zero.
      const left = getComputedStyle(box).direction === 'rtl' ? box.scrollLeft + x : box.scrollLeft;
      box.toggleAttribute('data-fade-left', x > 1 && left > 1);
      box.toggleAttribute('data-fade-right', x > 1 && left < x - 1);
      box.toggleAttribute('data-fade-top', y > 1 && box.scrollTop > 1);
      box.toggleAttribute('data-fade-bottom', y > 1 && box.scrollTop < y - 1);
    };

    // Scrolls only this box: scrollIntoView would move the whole page as well.
    const reveal = (behavior: ScrollBehavior): void => {
      const tab = list.querySelector('[role=tab][aria-selected=true]');
      if (!tab) return;
      const outer = box.getBoundingClientRect();
      const inner = tab.getBoundingClientRect();
      const room = 40;
      const past = (start: number, end: number, from: number, to: number): number =>
        start < from + room ? start - from - room : end > to - room ? Math.min(end - to + room, start - from - room) : 0;
      const left = past(inner.left, inner.right, outer.left, outer.right);
      const top = past(inner.top, inner.bottom, outer.top, outer.bottom);
      if (left || top) box.scrollBy({ left, top, behavior });
    };

    measure();
    reveal('instant');
    fade();
    box.addEventListener('scroll', fade, { passive: true });
    const size = new ResizeObserver(() => {
      measure();
      reveal('instant');
      fade();
    });
    size.observe(box);
    size.observe(list);
    const choice = new MutationObserver(() => reveal(prefersReducedMotion() ? 'instant' : 'smooth'));
    choice.observe(list, { subtree: true, attributes: true, attributeFilter: ['aria-selected'] });
    return () => {
      box.removeEventListener('scroll', fade);
      size.disconnect();
      choice.disconnect();
    };
  }, []);
  return ref;
}

export interface TabsListProps extends Omit<TabsPrimitive.List.Props, 'className'> {
  /**
   * `block` cuts the tabs from one block and slides an ink piece under the
   * text. `line` slides a bar beneath them.
   * @default 'block'
   */
  variant?: TabsVariant;
  /**
   * Chooses a tab as soon as an arrow key reaches it. Turn it off when a panel
   * takes time to load, and when the tabs are links.
   * @default true
   */
  activateOnFocus?: boolean;
  className?: string;
}

/** The row, or column, of tabs. It scrolls when they do not fit. */
function TabsList({ variant = 'block', activateOnFocus = true, className, children, onFocus, ...props }: TabsListProps) {
  const vertical = use(VerticalContext);
  const scroller = useScroller();
  const block = variant === 'block';

  return (
    <TabsContext value={variant}>
      <div
        ref={scroller}
        data-slot="tabs-scroller"
        // While it scrolls, padding leaves room for the focus ring. It is taken back at the start, where that cannot widen the page.
        className={cn(
          'snitt-tabs-fade max-w-full min-w-0 [scrollbar-width:none] data-fits:overflow-visible data-overflow:-my-1 data-overflow:-ms-1 data-overflow:max-w-[calc(100%+var(--spacing))] data-overflow:overscroll-contain data-overflow:p-1',
          vertical ? 'max-h-full shrink-0 overflow-y-auto' : 'overflow-x-auto',
        )}
      >
        <TabsPrimitive.List
          data-slot="tabs-list"
          data-variant={variant}
          activateOnFocus={activateOnFocus}
          onFocus={(event) => {
            onFocus?.(event);
            // Tabbing back in goes to the chosen tab, not to the one the arrows last reached.
            const list = event.currentTarget;
            const from = event.relatedTarget;
            if (from && list.contains(from)) return;
            if (!event.target.matches('[role=tab][aria-selected=false]:focus-visible')) return;
            list.querySelector<HTMLElement>('[role=tab][aria-selected=true]:not([data-ghost])')?.focus();
          }}
          className={cn(
            'relative isolate',
            vertical ? 'w-max min-w-32' : 'w-max',
            block
              ? [
                  vertical ? 'sn-cut-y' : 'sn-cut-x',
                  // The block comes apart around the chosen tab.
                  vertical
                    ? '[&>:has(+[data-active])]:rounded-b-lg [&>[data-active]+[role=tab]]:rounded-t-lg'
                    : '[&>:has(+[data-active])]:rounded-e-lg [&>[data-active]+[role=tab]]:rounded-s-lg',
                ]
              : [
                  'flex gap-1',
                  vertical
                    ? 'flex-col shadow-[inset_1px_0_0_var(--border)] rtl:shadow-[inset_-1px_0_0_var(--border)]'
                    : 'min-w-full shadow-[inset_0_-1px_0_var(--border)]',
                ],
            className,
          )}
          {...props}
        >
          {children}
          {block ? (
            <Glider match="[data-active]" invert />
          ) : (
            <Glider
              match="[data-active]"
              // The same piece, shaved down to a bar. The insets it is given still make it stretch.
              className={cn(
                'z-1 rounded-full forced-colors:bg-[Highlight] forced-colors:[forced-color-adjust:none]',
                vertical ? 'w-0.5 inset-e-auto!' : 'top-auto! h-0.5',
              )}
            />
          )}
        </TabsPrimitive.List>
      </div>
    </TabsContext>
  );
}

export interface TabsTriggerProps extends Omit<TabsPrimitive.Tab.Props, 'className'> {
  className?: string;
}

/** One tab: text, with an icon or a `TabsCount` if it helps. */
function TabsTrigger({ className, ...props }: TabsTriggerProps) {
  const variant = use(TabsContext);
  const vertical = use(VerticalContext);

  return (
    <TabsPrimitive.Tab
      data-slot="tabs-trigger"
      className={cn(
        'relative inline-flex h-9 shrink-0 items-center gap-2 border border-transparent px-3.5 text-sm font-medium whitespace-nowrap select-none',
        vertical ? 'justify-start' : 'justify-center',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        'sn-press sn-focus sn-target cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50',
        variant === 'block'
          ? [
              'rounded-lg bg-block text-secondary-foreground not-data-disabled:hover:bg-block-hover data-active:sn-loose data-active:[translate:none]!',
              // Until the ink piece is there, and before hydration, the chosen tab draws its own.
              '[:where(:not([data-gliding]))>&]:data-active:bg-foreground [:where(:not([data-gliding]))>&]:data-active:text-background',
              // Once the ink covers it, its own block goes, or a pale rim would show around the ink.
              'not-forced-colors:[[data-gliding]>&]:data-active:bg-transparent',
            ]
          : [
              'rounded-md text-muted-foreground not-data-disabled:hover:bg-accent not-data-disabled:hover:text-accent-foreground data-active:text-foreground',
              // Also while the Glider draws the bar: an empty box left in the row would take a gap.
              'data-active:before:absolute',
              '[:where(:not([data-gliding]))>&]:data-active:before:absolute [:where(:not([data-gliding]))>&]:data-active:before:bg-foreground',
              vertical
                ? 'data-active:before:inset-y-0 data-active:before:inset-s-0 data-active:before:w-0.5'
                : 'data-active:before:inset-x-0 data-active:before:bottom-0 data-active:before:h-0.5',
            ],
        className,
      )}
      {...props}
    />
  );
}

/** A number beside a tab’s name, such as how many orders are waiting. */
function TabsCount({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="tabs-count"
      className={cn(
        '-me-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-transparent bg-background px-1.5 text-xs text-foreground tabular-nums in-data-[variant=line]:bg-block in-data-[variant=line]:text-secondary-foreground',
        className,
      )}
      {...props}
    />
  );
}

export interface TabsContentProps extends Omit<TabsPrimitive.Panel.Props, 'className'> {
  className?: string;
}

/**
 * What one tab shows. It comes in from the side you moved towards. Wrap the
 * panels in `AutoHeight` when the box around them should follow their height.
 */
function TabsContent({ className, ...props }: TabsContentProps) {
  return (
    <TabsPrimitive.Panel
      data-slot="tabs-content"
      className={cn(
        'sn-focus min-w-0 flex-1 rounded-lg text-sm [transition:opacity_160ms_var(--ease-snap),translate_var(--spring-move)]',
        'data-starting-style:opacity-0 data-ending-style:hidden',
        'data-starting-style:data-[activation-direction=right]:translate-x-3 data-starting-style:data-[activation-direction=left]:-translate-x-3',
        'data-starting-style:data-[activation-direction=down]:translate-y-3 data-starting-style:data-[activation-direction=up]:-translate-y-3',
        'in-data-[input=keyboard]:transition-none in-data-[input=keyboard]:data-starting-style:translate-none! in-data-[input=keyboard]:data-starting-style:opacity-100',
        'motion-reduce:data-starting-style:translate-none!',
        className,
      )}
      {...props}
    />
  );
}

export { Tabs, TabsContent, TabsCount, TabsList, TabsTrigger };
