'use client';

import { useRender } from '@base-ui/react/use-render';
import {
  Children,
  createContext,
  isValidElement,
  use,
  useEffect,
  useMemo,
  useRef,
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, pickLabel } from '../../lib/labels.ts';
import { prefersReducedMotion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

const defaultLabels = defineLabels({ navigation: 'Tabs', badge: { other: '{count} new' } });

interface Slot {
  /** Position in the bar. */
  index: number;
  chosen: boolean;
  /** After the chosen one, so it has been pushed along. */
  after: boolean;
  /** The second copy, which only paints the ink. */
  ink: boolean;
  choose: () => void;
}

const SlotContext = createContext<Slot>({ index: 0, chosen: false, after: false, ink: false, choose: () => {} });

export interface TabBarProps extends Omit<ComponentProps<'nav'>, 'defaultValue' | 'onChange'> {
  /** The chosen tab. With a router, derive it from the address. */
  value?: string;
  /** The tab chosen at first. */
  defaultValue?: string;
  /** Called when another tab is chosen. */
  onValueChange?: (value: string) => void;
  /** `TabBarItem` elements, three to five of them. */
  children: ReactNode;
}

/**
 * The bar at the bottom of a phone app. The chosen tab comes loose and takes
 * its name with it, and the others make room.
 */
function TabBar({ value: valueProp, defaultValue = '', onValueChange, className, children, ref, ...props }: TabBarProps) {
  const labels = useLabels('tab-bar', defaultLabels);
  const [value, setValue] = useControllableState({ value: valueProp, defaultValue, onChange: onValueChange });
  const nav = useRef<HTMLElement>(null);
  const both = useMemo(() => mergeRefs(nav, ref), [ref]);
  const items = Children.toArray(children).filter((child) => isValidElement<{ value: string }>(child));
  const selected = items.findIndex((item) => item.props.value === value);

  // Whatever takes focus must come to rest above the bar, not behind it.
  useEffect(() => {
    const bar = nav.current;
    if (!bar) return;
    let root: HTMLElement = document.documentElement;
    for (let node = bar.parentElement; node && node !== document.body && node !== root; node = node.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(node).overflowY)) {
        root = node;
        break;
      }
    }
    const before = root.style.scrollPaddingBottom;
    const pad = (): void => {
      root.style.scrollPaddingBottom = `${bar.offsetHeight}px`;
    };
    pad();
    const size = new ResizeObserver(pad);
    size.observe(bar);
    return () => {
      size.disconnect();
      root.style.scrollPaddingBottom = before;
    };
  }, []);

  const track = {
    '--count': items.length,
    '--selected': Math.max(0, selected),
    // With nothing chosen they share the width evenly.
    '--small':
      selected < 0
        ? 'calc(100cqi / var(--count))'
        : // Wide enough to press, and never so wide that the name of the chosen one is squeezed.
          'clamp(2.75rem, calc((100cqi - 8rem) / max(1, var(--count) - 1)), 3.75rem)',
    '--big': 'calc(100cqi - (var(--count) - 1) * var(--small))',
  } as CSSProperties;

  const layer = (ink: boolean): ReactNode =>
    items.map((item, index) => (
      <SlotContext
        key={item.key}
        value={{ index, ink, chosen: index === selected, after: selected >= 0 && index > selected, choose: () => setValue(item.props.value) }}
      >
        {item}
      </SlotContext>
    ));

  return (
    <nav
      ref={both}
      data-slot="tab-bar"
      aria-label={labels.navigation}
      className={cn(
        'sticky bottom-0 z-40 w-full px-2 pt-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-card-foreground',
        className,
      )}
      {...props}
    >
      <div className="@container mx-auto max-w-md rounded-full border border-transparent bg-card p-1 shadow-lg">
        <div className="relative h-12" style={track}>
          <ul className="absolute inset-0">{layer(false)}</ul>
          {selected < 0 ? null : (
            // The same tabs again, in the opposite colours, seen through a window
            // that slides. Icon and name turn colour exactly at its edge.
            <ul
              aria-hidden="true"
              inert
              data-slot="tab-bar-indicator"
              className="pointer-events-none absolute inset-0 z-2 bg-foreground text-background [clip-path:inset(0_calc(100%-var(--selected)*var(--small)-var(--big))_0_calc(var(--selected)*var(--small))_round_999px)] [transition:clip-path_var(--spring-move)] motion-reduce:transition-none rtl:[clip-path:inset(0_calc(var(--selected)*var(--small))_0_calc(100%-var(--selected)*var(--small)-var(--big))_round_999px)] forced-colors:hidden"
            >
              {layer(true)}
            </ul>
          )}
        </div>
      </div>
    </nav>
  );
}

export interface TabBarItemProps extends Omit<ComponentProps<'a'>, 'children'> {
  /** What the bar reports when this tab is chosen. */
  value: string;
  /** An icon. */
  icon: ReactNode;
  /** A count of what is new. Zero shows nothing. */
  badge?: number;
  /** The name. Keep it to one short word. */
  children: ReactNode;
  /** Your router's link. Without it and without `href` the tab is a button. */
  render?: ReactElement;
}

/** One place in the app. */
function TabBarItem({ value, icon, badge, children, render, href, className, onClick, ref, ...props }: TabBarItemProps) {
  const labels = useLabels('tab-bar', defaultLabels);
  const locale = useLocale();
  const { index, chosen, after, ink, choose } = use(SlotContext);
  const count = badge ? numberFormat(locale, { notation: 'compact' }).format(badge) : null;
  const link = Boolean(href ?? render);

  const content = (
    <>
      <span
        className={cn(
          'relative flex shrink-0 transition-[scale,margin] duration-150 group-active/tab:scale-90 motion-reduce:scale-100 [&_svg]:size-5',
          // Room for the badge, which leans out to this side.
          chosen && count !== null && 'ms-2.5',
        )}
      >
        {icon}
        {count === null ? null : (
          <span
            data-slot="tab-bar-badge"
            aria-hidden="true"
            className={cn(
              'absolute -top-1.5 inset-s-3 flex h-4 min-w-4 items-center justify-center rounded-full border border-transparent bg-primary px-1 text-[0.625rem] leading-none font-semibold text-primary-foreground tabular-nums transition-[translate,scale,opacity] duration-300 ease-drawer starting:scale-75 starting:opacity-0 motion-reduce:transition-[opacity]',
              // Beside its name it leans the other way, so the two never meet.
              chosen && '-translate-x-[calc(100%-0.25rem)] rtl:translate-x-[calc(100%-0.25rem)]',
            )}
          >
            {count}
          </span>
        )}
      </span>
      {/* It keeps its place in the name of the tab while it is out of sight. */}
      <span
        className={cn(
          'min-w-0 overflow-hidden text-sm font-medium whitespace-nowrap text-ellipsis transition-[max-width,opacity,padding] duration-300 ease-drawer motion-reduce:transition-[opacity]',
          chosen ? 'max-w-40 ps-2 opacity-100' : 'max-w-0 ps-0 opacity-0',
        )}
      >
        {children}
      </span>
      {/* The count is written short, as in “1.2K”, while the plural form follows the whole number. */}
      {count === null ? null : <span className="sr-only">, {pickLabel(locale, labels.badge, badge ?? 0).replace('{count}', count)}</span>}
    </>
  );

  const styles = cn(
    'relative flex size-full min-w-0 items-center justify-center overflow-hidden rounded-full px-2 no-underline select-none',
    'group/tab',
    !ink && 'sn-focus cursor-pointer',
    !ink && chosen && 'forced-colors:sn-loose',
    className,
  );

  const element = useRender({
    defaultTagName: link ? 'a' : 'button',
    // The ink copy is only paint: no link, no id, nothing that can be reached.
    render: ink ? <span /> : (render as useRender.RenderProp),
    ref: ink ? undefined : ref,
    props: ink
      ? { className: styles, children: content }
      : {
          'data-slot': 'tab-bar-item',
          'data-active': chosen ? '' : undefined,
          'aria-current': chosen ? 'page' : undefined,
          type: link ? undefined : 'button',
          href,
          className: styles,
          children: content,
          ...props,
          onClick: (event: MouseEvent<HTMLAnchorElement>) => {
            onClick?.(event);
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            if (!chosen) {
              choose();
              return;
            }
            // Pressing the tab you are on goes back to the top, as phone apps do.
            const behavior = prefersReducedMotion() ? 'auto' : 'smooth';
            let node = event.currentTarget.closest('nav')?.parentElement;
            while (node && node !== document.body && !/auto|scroll/.test(getComputedStyle(node).overflowY)) node = node.parentElement;
            (node && node !== document.body ? node : window).scrollTo({ top: 0, behavior });
          },
        },
  });

  return (
    <li
      data-slot="tab-bar-slot"
      style={{ '--index': index, '--after': after ? 1 : 0 } as CSSProperties}
      className={cn(
        'absolute inset-y-0 inset-s-0 [transition:translate_var(--spring-move),width_var(--spring-move)] motion-reduce:transition-none',
        '[translate:calc(var(--index)*var(--small)+var(--after)*(var(--big)-var(--small)))_0] rtl:[translate:calc((var(--index)*var(--small)+var(--after)*(var(--big)-var(--small)))*-1)_0]',
        chosen ? 'w-(--big)' : 'w-(--small)',
      )}
    >
      {element}
    </li>
  );
}

export { TabBar, TabBarItem };
