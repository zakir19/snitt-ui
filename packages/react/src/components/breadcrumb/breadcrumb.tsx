'use client';

import { useRender } from '@base-ui/react/use-render';
import { ChevronRightIcon, EllipsisIcon } from 'lucide-react';
import { useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactElement, type ReactNode } from 'react';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLinkItem,
  DropdownMenuTrigger,
} from '../dropdown-menu/dropdown-menu.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { nav: 'Breadcrumb', more: 'Show more pages', collapsed: 'More pages' };

export interface BreadcrumbProps extends ComponentProps<'nav'> {
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/** Where this page sits, as a trail of links back up. */
function Breadcrumb({ labels, className, ...props }: BreadcrumbProps) {
  const text = useLabels('breadcrumb', defaultLabels, labels);
  return <nav data-slot="breadcrumb" aria-label={text.nav} className={cn('min-w-0', className)} {...props} />;
}

interface Spot {
  text: string;
  left: number;
  top: number;
  width: number;
}

/**
 * The ink is where you are, so when you move it travels: it leaves the crumb
 * you were on and lands on the new one, leaving the old name behind as a link.
 */
function watchPage(list: HTMLOListElement): () => void {
  const page = (): HTMLElement | null => list.querySelector<HTMLElement>('[aria-current=page]');
  const spot = (element: HTMLElement): Spot => ({
    text: element.textContent ?? '',
    left: element.offsetLeft,
    top: element.offsetTop,
    width: element.offsetWidth,
  });
  const first = page();
  let last = first ? spot(first) : undefined;
  let seen = new Set(list.children);

  const observer = new MutationObserver(() => {
    const element = page();
    const next = element ? spot(element) : undefined;
    if (element && next && last && next.text !== last.text) {
      const rtl = getComputedStyle(list).direction === 'rtl';
      // The piece starts over the old one: same leading edge, same width.
      const x = rtl ? last.left + last.width - next.left - next.width : last.left - next.left;
      const spare = Math.max(0, next.width - last.width);
      const clip = rtl ? `inset(0 0 0 ${spare}px round 999px)` : `inset(0 ${spare}px 0 0 round 999px)`;
      motion(
        element,
        { translate: [`${x}px ${last.top - next.top}px`, '0px 0px'], clipPath: [clip, 'inset(0 0px 0 0px round 999px)'] },
        { spring: 'move' },
      );
      // What was not there before appears behind the ink as it passes.
      for (const child of list.children) {
        if (!seen.has(child) && !child.contains(element)) motion(child, { opacity: [0, 1] }, { duration: 200 });
      }
    }
    last = next;
    seen = new Set(list.children);
  });
  observer.observe(list, { childList: true, subtree: true, characterData: true });
  const size = new ResizeObserver(() => {
    const element = page();
    if (element && element.textContent === last?.text) last = spot(element);
  });
  size.observe(list);
  return () => {
    observer.disconnect();
    size.disconnect();
  };
}

/** The ordered list of crumbs and separators. */
function BreadcrumbList({ className, ref, ...props }: ComponentProps<'ol'>) {
  // One stable ref: a new one on every render would forget where the ink was.
  const attach = useMemo(() => mergeRefs((list: HTMLOListElement | null) => (list ? watchPage(list) : undefined), ref), [ref]);
  return (
    <ol
      ref={attach}
      data-slot="breadcrumb-list"
      className={cn('relative flex min-w-0 flex-wrap items-center gap-1 text-sm', className)}
      {...props}
    />
  );
}

/** One crumb: a link, the current page or the ellipsis. */
function BreadcrumbItem({ className, ...props }: ComponentProps<'li'>) {
  return <li data-slot="breadcrumb-item" className={cn('inline-flex min-w-0 items-center', className)} {...props} />;
}

export interface BreadcrumbLinkProps extends ComponentProps<'a'> {
  /** Your router’s link, for example `render={<Link to="/orders" />}`. */
  render?: ReactElement;
}

const crumb = 'relative inline-flex h-7 max-w-full min-w-0 items-center border border-transparent px-2';

/** A step back up the trail. */
function BreadcrumbLink({ render, className, ref, children, ...props }: BreadcrumbLinkProps) {
  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'breadcrumb-link',
      className: cn(
        crumb,
        'sn-press sn-focus sn-target rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        className,
      ),
      children: <span dir="auto" className="truncate">{children}</span>,
      ...props,
    },
  });
}

/** The page you are on. Always the last crumb. */
function BreadcrumbPage({ className, children, ...props }: ComponentProps<'span'>) {
  return (
    <span
      data-slot="breadcrumb-page"
      aria-current="page"
      className={cn(
        crumb,
        'sn-loose bg-foreground px-3 font-medium text-background',
        className,
      )}
      {...props}
    >
      <span dir="auto" className="truncate">{children}</span>
    </span>
  );
}

/** Sits between two crumbs. Screen readers skip it. */
function BreadcrumbSeparator({ className, children, ...props }: ComponentProps<'li'>) {
  return (
    <li
      data-slot="breadcrumb-separator"
      role="presentation"
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center text-muted-foreground [&_svg]:size-3.5', className)}
      {...props}
    >
      {children ?? <ChevronRightIcon className="rtl:-scale-x-100" />}
    </li>
  );
}

export interface BreadcrumbCrumb {
  /** What the crumb says. */
  label: string;
  /** Where it goes. The last crumb is the current page and needs none. */
  href?: string;
  /** Your router’s link for this crumb, for example `<Link to="/orders" />`. */
  render?: ReactElement;
}

export interface BreadcrumbEllipsisProps extends Omit<ComponentProps<'span'>, 'children'> {
  /** The crumbs folded away. With them it is a button that opens a menu. */
  items?: BreadcrumbCrumb[];
  /** Replaces the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/** Stands for crumbs that are not shown. */
function BreadcrumbEllipsis({ items, labels, className, ...props }: BreadcrumbEllipsisProps) {
  const text = useLabels('breadcrumb', defaultLabels, labels);
  if (!items) {
    return (
      <span data-slot="breadcrumb-ellipsis" className={cn('inline-flex size-7 items-center justify-center text-muted-foreground', className)} {...props}>
        <EllipsisIcon aria-hidden="true" className="size-4" />
        <span className="sr-only">{text.collapsed}</span>
      </span>
    );
  }
  return (
    <span data-slot="breadcrumb-ellipsis" className={cn('inline-flex', className)} {...props}>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={text.more}
          className="sn-press sn-focus sn-target relative inline-flex size-7 cursor-pointer items-center justify-center rounded-md border border-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground data-popup-open:bg-accent data-popup-open:text-accent-foreground"
        >
          <EllipsisIcon aria-hidden="true" className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          {items.map((item) => (
            <DropdownMenuLinkItem key={`${item.href} ${item.label}`} closeOnClick render={item.render ?? <a href={item.href} />}>
              {item.label}
            </DropdownMenuLinkItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
}

/** How many crumbs after the first have to go into the menu for the rest to fit. */
function useFolded(count: number) {
  const nav = useRef<HTMLElement>(null);
  const ruler = useRef<HTMLDivElement>(null);
  const [folded, setFolded] = useState(0);

  useLayoutEffect(() => {
    const box = nav.current;
    const row = ruler.current;
    if (!box || !row) return;
    const measure = (): void => {
      const widths = [...row.children].map((child) => (child as HTMLElement).offsetWidth);
      const ellipsis = widths.pop() ?? 0;
      const gap = parseFloat(getComputedStyle(row).columnGap) || 0;
      let total = widths.reduce((sum, width) => sum + width + gap, -gap);
      let next = 0;
      while (total > box.clientWidth && next < count - 2) {
        next += 1;
        total -= (widths[next] ?? 0) + gap;
        if (next === 1) total += ellipsis + gap;
      }
      setFolded(next);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(row);
    return () => observer.disconnect();
  }, [count]);

  return { nav, ruler, folded };
}

export interface BreadcrumbTrailProps extends Omit<BreadcrumbProps, 'children'> {
  /** From the top level to the current page, which comes last. */
  items: BreadcrumbCrumb[];
}

const separator = (key: string): ReactNode => <BreadcrumbSeparator key={key} />;

/**
 * A whole breadcrumb from a list of crumbs. When there is no room, the ones in
 * the middle fold into a menu, and long names are cut short.
 */
function BreadcrumbTrail({ items, labels, className, ref, ...props }: BreadcrumbTrailProps) {
  const { nav, ruler, folded } = useFolded(items.length);
  // Ours and theirs: a ref of your own must not stop the folding.
  const attach = useMemo(() => mergeRefs(nav, ref), [nav, ref]);
  const last = items.length - 1;
  const shown = items.map((item, index) => ({ item, index })).filter(({ index }) => index === 0 || index > folded);

  return (
    <Breadcrumb ref={attach} labels={labels} className={cn('relative w-full', className)} {...props}>
      <BreadcrumbList className="flex-nowrap">
        {shown.flatMap(({ item, index }, position) => [
          position > 0 ? separator(`s${index}`) : null,
          position === 1 && folded > 0 ? (
            <BreadcrumbItem key="more" className="shrink-0">
              <BreadcrumbEllipsis items={items.slice(1, folded + 1)} labels={labels} />
            </BreadcrumbItem>
          ) : null,
          position === 1 && folded > 0 ? separator('more-s') : null,
          <BreadcrumbItem key={`${index} ${item.label}`} className={cn(index === 0 && last > 0 && 'max-w-2/5 shrink-0')}>
            {index === last ? (
              <BreadcrumbPage>{item.label}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink href={item.href} render={item.render}>
                {item.label}
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>,
        ])}
      </BreadcrumbList>
      {/* Every crumb at its full width, never seen, so the fit can be worked out without trying it. */}
      <div aria-hidden="true" className="invisible absolute inset-s-0 top-0 h-0 w-full overflow-hidden">
        <div ref={ruler} className="flex w-max gap-1 text-sm">
          {items.map((item, index) => (
            <span key={`${index} ${item.label}`} className="inline-flex items-center gap-1 whitespace-nowrap">
              {index > 0 ? <span className="size-3.5" /> : null}
              <span className={cn('border border-transparent px-2', index === last && 'px-3 font-medium')}>{item.label}</span>
            </span>
          ))}
          <span className="inline-flex items-center gap-1">
            <span className="size-3.5" />
            <span className="size-7" />
          </span>
        </div>
      </div>
    </Breadcrumb>
  );
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  BreadcrumbTrail,
};
