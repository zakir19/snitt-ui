'use client';

import { useRender } from '@base-ui/react/use-render';
import { ChevronLeftIcon, ChevronRightIcon, EllipsisIcon } from 'lucide-react';
import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { Glider } from '../glider/glider.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NativeSelect, NativeSelectOption } from '../native-select/native-select.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Swap } from '../swap/swap.tsx';

const defaultLabels = defineLabels({
  nav: 'Pagination',
  previous: 'Previous page',
  next: 'Next page',
  page: 'Page {page}',
  status: 'Page {page} of {count}',
  more: 'More pages',
  pageSize: 'Rows per page',
});

export type PaginationLabels = Partial<typeof defaultLabels>;

export interface PaginationProps extends ComponentProps<'nav'> {
  /** Replaces the built-in texts. */
  labels?: PaginationLabels;
}

/** The navigation landmark around the pages. */
function Pagination({ labels, className, ...props }: PaginationProps) {
  const text = useLabels('pagination', defaultLabels, labels);
  return (
    <nav
      data-slot="pagination"
      aria-label={text.nav}
      className={cn('@container/pagination flex w-full min-w-0 justify-center', className)}
      {...props}
    />
  );
}

/** The pages, cut from one block. The ink piece slides to the one you are on. */
function PaginationContent({ className, children, ...props }: ComponentProps<'ul'>) {
  return (
    <div data-slot="pagination-track" className="group/pages relative isolate w-fit max-w-full">
      <ul data-slot="pagination-content" className={cn('sn-cut-x', className)} {...props}>
        {children}
      </ul>
      {/* Beside the list, not in it: a list may only hold its items. */}
      <Glider match="[aria-current=page]" />
    </div>
  );
}

/** One cell of the block. */
function PaginationItem({ className, ...props }: ComponentProps<'li'>) {
  return (
    <li
      data-slot="pagination-item"
      className={cn(
        'relative flex h-9 min-w-9 items-stretch rounded-lg',
        // The block itself is a layer behind the text, so the ink can slide in between.
        'before:absolute before:inset-0 before:-z-2 before:rounded-[inherit] before:bg-block before:[transition:background-color_120ms] has-[:is(a[href],button:not([aria-disabled]))]:hover:before:bg-block-hover',
        'has-aria-[current=page]:sn-loose has-aria-[current=page]:before:bg-block',
        // Without a glider, which is the case before hydration, the current cell draws its own ink.
        '[:where(:not([data-gliding]))>ul>&]:has-aria-[current=page]:before:bg-foreground',
        className,
      )}
      {...props}
    />
  );
}

export interface PaginationLinkProps extends ComponentProps<'a'> {
  /** Marks the page you are on. */
  isActive?: boolean;
  /** Your router’s link, or a `<button type="button" />` when there is no address. */
  render?: ReactElement;
}

/** A page to go to. */
function PaginationLink({ isActive = false, render, className, ref, ...props }: PaginationLinkProps) {
  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'pagination-link',
      'aria-current': isActive ? ('page' as const) : undefined,
      className: cn(
        'sn-press sn-focus sn-target relative inline-flex min-w-9 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-[inherit] border border-transparent px-2 text-sm font-medium whitespace-nowrap text-secondary-foreground tabular-nums select-none',
        'aria-[current=page]:text-background in-data-gliding:aria-[current=page]:forced-colors:text-[HighlightText]',
        'aria-disabled:cursor-not-allowed aria-disabled:text-muted-foreground',
        // The ink takes a moment to get here, so the text waits before it turns over. Only the colour waits.
        'in-data-gliding:aria-[current=page]:[transition-delay:0ms,0ms,80ms,0ms,0ms,0ms,0ms] motion-reduce:[transition-delay:0ms]!',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className,
      ),
      ...props,
    },
  });
}

/** Goes one page back. Give it text to show beside the arrow. */
function PaginationPrevious({ children, labels, ...props }: PaginationLinkProps & { labels?: PaginationLabels }) {
  const text = useLabels('pagination', defaultLabels, labels);
  return (
    <PaginationLink aria-label={children ? undefined : text.previous} {...props}>
      <ChevronLeftIcon aria-hidden="true" className="rtl:-scale-x-100" />
      {children}
    </PaginationLink>
  );
}

/** Goes one page on. Give it text to show beside the arrow. */
function PaginationNext({ children, labels, ...props }: PaginationLinkProps & { labels?: PaginationLabels }) {
  const text = useLabels('pagination', defaultLabels, labels);
  return (
    <PaginationLink aria-label={children ? undefined : text.next} {...props}>
      {children}
      <ChevronRightIcon aria-hidden="true" className="rtl:-scale-x-100" />
    </PaginationLink>
  );
}

/** Stands for the pages left out. */
function PaginationEllipsis({ labels, className, ...props }: ComponentProps<'span'> & { labels?: PaginationLabels }) {
  const text = useLabels('pagination', defaultLabels, labels);
  return (
    <span
      data-slot="pagination-ellipsis"
      className={cn('flex min-w-9 flex-1 items-center justify-center text-muted-foreground', className)}
      {...props}
    >
      <EllipsisIcon aria-hidden="true" className="size-4" />
      <span className="sr-only">{text.more}</span>
    </span>
  );
}

type Slot = number | 'gap';

const range = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);

/**
 * Which numbers to show. There are always as many cells as there can be, so the
 * block never changes width and the arrows stay under the finger.
 */
function pageSlots(page: number, count: number, siblings: number, boundaries: number): Slot[] {
  if (count <= boundaries * 2 + siblings * 2 + 3) return range(1, count);
  const start = Math.max(boundaries + 2, Math.min(page - siblings, count - boundaries - 1 - siblings * 2));
  const end = start + siblings * 2;
  return [
    ...range(1, boundaries),
    start > boundaries + 2 ? 'gap' : boundaries + 1,
    ...range(start, end),
    end < count - boundaries - 1 ? 'gap' : count - boundaries,
    ...range(count - boundaries + 1, count),
  ];
}

export interface PaginationBarProps extends Omit<PaginationProps, 'children' | 'onChange'> {
  /** The page shown, counting from 1. */
  page?: number;
  /** The first page shown when it keeps track itself. @default 1 */
  defaultPage?: number;
  /** How many pages there are. */
  pageCount: number;
  /** Called with the page that was asked for. */
  onPageChange?: (page: number) => void;
  /**
   * Makes every page a link to this address. With `onPageChange` as well, a
   * plain click stays on the page and only calls you.
   */
  getHref?: (page: number) => string;
  /** Numbers shown on each side of the current one. @default 1 */
  siblings?: number;
  /** Numbers always shown at each end. @default 1 */
  boundaries?: number;
}

/**
 * A whole pagination from a page and a count. In a narrow space the numbers
 * make way for “Page 3 of 12”.
 */
function PaginationBar({
  page: pageProp,
  defaultPage = 1,
  pageCount,
  onPageChange,
  getHref,
  siblings = 1,
  boundaries = 1,
  labels,
  ref,
  ...props
}: PaginationBarProps) {
  const locale = useLocale();
  const text = useLabels('pagination', defaultLabels, labels);
  const format = (value: number): string => numberFormat(locale).format(value);
  const count = Math.max(1, pageCount);
  const [own, setPage] = useControllableState({ value: pageProp, defaultValue: defaultPage, onChange: onPageChange });
  const page = Math.max(1, Math.min(count, own));

  const [last, setLast] = useState<{ page: number; direction: 'up' | 'down' }>({ page, direction: 'up' });
  if (last.page !== page) setLast({ page, direction: page > last.page ? 'up' : 'down' });

  const nav = useRef<HTMLElement>(null);
  /** Set by a press on a number, whose cell may show another page afterwards. */
  const chosen = useRef(false);
  const announced = useRef(page);
  // Ours and theirs: a ref of your own must not take the one that moves focus.
  const attach = useMemo(() => mergeRefs(nav, ref), [ref]);

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  // Only when the page changes: a new one may arrive after a round trip to a server.
  useLayoutEffect(() => {
    if (!chosen.current) return;
    chosen.current = false;
    // Someone who has moved elsewhere in the meantime is left there.
    if (document.activeElement !== document.body && !nav.current?.contains(document.activeElement)) return;
    nav.current?.querySelector<HTMLElement>('[aria-current=page]')?.focus({ preventScroll: true });
  }, [page]);

  useLayoutEffect(() => {
    if (announced.current === page) return;
    announced.current = page;
    announce(fillLabel(locale, text.status, { page, count }));
  });

  const go = (target: number, number: boolean) => (event: MouseEvent) => {
    if (getHref) {
      // Opening in a new tab or window is left to the browser.
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (!onPageChange) return;
      event.preventDefault();
    }
    if (target < 1 || target > count || target === page) return;
    // Safari does not focus what is clicked, and there is then nothing to move.
    chosen.current = number && nav.current?.contains(document.activeElement) === true;
    setPage(target);
  };

  // Without addresses the pages are buttons.
  const link: ReactElement | undefined = getHref ? undefined : <button type="button" />;
  const step = (target: number) => {
    const off = target < 1 || target > count;
    return {
      render: link,
      // Kept focusable at the ends, so nobody is thrown to the top of the page.
      'aria-disabled': off || undefined,
      href: getHref && !off ? getHref(target) : undefined,
      role: getHref && off ? 'link' : undefined,
      // A link without an address cannot be focused on its own.
      tabIndex: getHref && off ? 0 : undefined,
      onClick: go(target, false),
      labels,
    };
  };

  const status: ReactNode[] = text.status.split(/(\{page\}|\{count\})/).map((part) => {
    if (part === '{page}') return <NumberTicker key="page" value={page} />;
    if (part === '{count}') return <NumberTicker key="count" value={count} />;
    return part;
  });

  return (
    <Pagination ref={attach} labels={labels} {...props}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious {...step(page - 1)} />
        </PaginationItem>
        {pageSlots(page, count, siblings, boundaries).map((slot, index) => (
          // Keyed by position: the cell stays and its number rolls.
          <PaginationItem key={index} className="@max-[22rem]/pagination:hidden">
            {slot === 'gap' ? (
              <PaginationEllipsis labels={labels} />
            ) : (
              <PaginationLink
                isActive={slot === page}
                render={link}
                href={getHref?.(slot)}
                aria-label={fillLabel(locale, text.page, { page: slot })}
                onClick={go(slot, true)}
              >
                <Swap value={slot} direction={last.direction}>
                  {format(slot)}
                </Swap>
              </PaginationLink>
            )}
          </PaginationItem>
        ))}
        <PaginationItem className="hidden @max-[22rem]/pagination:flex">
          <span className="flex items-center justify-center px-3 text-sm text-secondary-foreground">
            {/* One run of text, so the words keep their order whichever way the page reads. */}
            <span dir="auto" className="whitespace-pre">
              {status}
            </span>
          </span>
        </PaginationItem>
        <PaginationItem>
          <PaginationNext {...step(page + 1)} />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export interface PaginationPageSizeProps extends Omit<ComponentProps<'label'>, 'onChange'> {
  /** Rows shown on a page now. */
  value: number;
  /** The sizes to choose from. */
  options: number[];
  /** Called with the chosen size. Go back to page 1 when you get it. */
  onValueChange: (value: number) => void;
  /** Replaces the built-in texts. */
  labels?: PaginationLabels;
}

/** Chooses how many rows a page holds. Put it beside the pages. */
function PaginationPageSize({ value, options, onValueChange, labels, className, ...props }: PaginationPageSizeProps) {
  const locale = useLocale();
  const text = useLabels('pagination', defaultLabels, labels);
  const id = useId();
  return (
    <label
      data-slot="pagination-page-size"
      htmlFor={id}
      className={cn('inline-flex items-center gap-2 text-sm whitespace-nowrap text-muted-foreground', className)}
      {...props}
    >
      {text.pageSize}
      <NativeSelect id={id} value={value} onChange={(event) => onValueChange(Number(event.target.value))} className="w-auto tabular-nums">
        {options.map((option) => (
          <NativeSelectOption key={option} value={option}>
            {numberFormat(locale).format(option)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </label>
  );
}

export {
  Pagination,
  PaginationBar,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPageSize,
  PaginationPrevious,
};
