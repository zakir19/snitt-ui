'use client';

import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import { Children, isValidElement, useMemo, type ComponentProps, type ReactElement } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export type ItemSize = 'sm' | 'default';
export type ItemMediaVariant = 'default' | 'icon' | 'image';

const itemVariants = cva(
  [
    'relative flex w-full min-w-0 flex-wrap items-center gap-3 rounded-xl border border-transparent bg-card text-start text-sm text-card-foreground in-data-[slot=item-row]:h-full in-data-[slot=item-row]:rounded-[inherit]',
  ],
  {
    variants: {
      size: { sm: 'min-h-11 px-3 py-2', default: 'min-h-14 px-4 py-3' } satisfies Record<ItemSize, string>,
    },
    defaultVariants: { size: 'default' },
  },
);

/** For a row that is a link or a button. It comes loose under the pointer. */
const interactive = [
  'sn-focus-inset cursor-pointer no-underline transition-[background-color,border-radius,scale] duration-150 not-disabled:hover:bg-accent not-disabled:hover:text-accent-foreground',
  'not-disabled:active:bg-accent not-disabled:active:text-accent-foreground not-in-data-[slot=item-row]:not-disabled:hover:rounded-loose not-in-data-[slot=item-row]:not-disabled:active:scale-[0.99]',
  'disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-colors',
];

export interface ItemProps extends Omit<ComponentProps<'div'>, 'className'> {
  /**
   * The height of the row.
   * @default 'default'
   */
  size?: ItemSize;
  /** Makes the row a link or a button: `render={<a href="…" />}`. Put no other controls in it then. */
  render?: ReactElement;
  className?: string;
}

/** One row: a setting, a person, a file. */
function Item({ size, render, className, ref, ...props }: ItemProps) {
  return useRender({
    defaultTagName: 'div',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'item',
      'data-interactive': render ? '' : undefined,
      type: render?.type === 'button' ? 'button' : undefined,
      className: cn(itemVariants({ size }), render && interactive, className),
      ...props,
    },
  });
}

/**
 * Lets the list take its new height with the rows, so whatever comes after it
 * travels along instead of jumping underneath them.
 */
function followHeight(list: HTMLElement): () => void {
  let height = list.offsetHeight;
  let running: Animation | undefined;
  const size = new ResizeObserver(() => {
    if (running?.playState !== 'running') height = list.offsetHeight;
  });
  size.observe(list);
  const rows = new MutationObserver((records) => {
    const real = records.some((record) =>
      [...record.addedNodes, ...record.removedNodes].some(
        (node) => node instanceof HTMLElement && !node.hasAttribute('data-ghost'),
      ),
    );
    if (!real) return;
    const from = running?.playState === 'running' ? list.getBoundingClientRect().height : height;
    running?.cancel();
    height = list.offsetHeight;
    if (from !== height) running = motion(list, { height: [`${from}px`, `${height}px`] }, { spring: 'move' });
  });
  rows.observe(list, { childList: true });
  return () => {
    size.disconnect();
    rows.disconnect();
  };
}

const controls = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * When the row that holds focus is removed, focus moves to the row that took its
 * place instead of dropping to the top of the page.
 */
function keepFocus(list: HTMLElement): () => void {
  let held: { row: Element; index: number } | undefined;
  const remember = (event: FocusEvent): void => {
    const row = (event.target as Element).closest('[data-slot=item-row]');
    if (row?.parentElement === list) held = { row, index: [...list.querySelectorAll(':scope > [data-slot=item-row]:not([data-ghost])')].indexOf(row) };
  };
  const forget = (event: FocusEvent): void => {
    if (event.relatedTarget && !list.contains(event.relatedTarget as Node)) held = undefined;
  };
  const rows = new MutationObserver(() => {
    if (!held || held.row.isConnected) return;
    const { index } = held;
    held = undefined;
    if (document.activeElement && document.activeElement !== document.body) return;
    const left = [...list.querySelectorAll<HTMLElement>(':scope > [data-slot=item-row]:not([data-ghost])')];
    const row = left[Math.min(index, left.length - 1)];
    const next = [...(row?.querySelectorAll<HTMLElement>(controls) ?? [])].find((control) => !control.matches(':disabled'));
    if (next) next.focus();
    else {
      list.tabIndex = -1;
      list.focus();
    }
  });
  list.addEventListener('focusin', remember);
  list.addEventListener('focusout', forget);
  rows.observe(list, { childList: true });
  return () => {
    list.removeEventListener('focusin', remember);
    list.removeEventListener('focusout', forget);
    rows.disconnect();
  };
}

/** Rows cut from one block. Rows that are added or removed make room for each other. */
function ItemGroup({ className, children, ref, ...props }: ComponentProps<'ul'>) {
  const motionRef = useListMotion<HTMLUListElement>();
  const list = useMemo(
    () =>
      mergeRefs<HTMLUListElement>(
        motionRef,
        (node) => (node ? followHeight(node) : undefined),
        (node) => (node ? keepFocus(node) : undefined),
        ref,
      ),
    [motionRef, ref],
  );
  return (
    <ul
      ref={list}
      data-slot="item-group"
      // A leaving row goes underneath, so the others close over it.
      className={cn('sn-cut-y relative isolate w-full list-none *:data-ghost:-z-10 sn-focus', className)}
      {...props}
    >
      {Children.toArray(children).map((child, index) => (
        <li
          key={isValidElement(child) ? child.key : index}
          data-slot="item-row"
          className={cn(
            'flex min-w-0 flex-col rounded-xl [transition:border-radius_var(--spring-loose),translate_var(--spring-pop)] motion-reduce:transition-none',
            // The row you point at, or reach by keyboard, comes loose from the block.
            '[@media(hover:hover)]:has-[>[data-interactive]:not(:disabled):hover]:rounded-loose has-[>[data-interactive]:focus-visible]:rounded-loose',
            // And the block comes apart around it: the rows beside it round off where they face it.
            '[@media(hover:hover)]:has-[+li>[data-interactive]:not(:disabled):hover]:rounded-b-lg [@media(hover:hover)]:[li:has(>[data-interactive]:not(:disabled):hover)+&]:rounded-t-lg',
            'has-[+li>[data-interactive]:focus-visible]:rounded-b-lg [li:has(>[data-interactive]:focus-visible)+&]:rounded-t-lg',
          )}
        >
          {child}
        </li>
      ))}
    </ul>
  );
}

export interface ItemMediaProps extends ComponentProps<'div'> {
  /**
   * `icon` for one quiet icon, `image` for a square picture, `default` for
   * anything that brings its own shape, such as an avatar.
   * @default 'default'
   */
  variant?: ItemMediaVariant;
}

const media: Record<ItemMediaVariant, string> = {
  default: '',
  icon: 'w-5 text-muted-foreground [&_svg]:size-5',
  image: 'size-11 overflow-hidden rounded-md bg-muted [&_img]:size-full [&_img]:object-cover',
};

/** The picture or icon at the start of a row. */
function ItemMedia({ variant = 'default', className, ...props }: ItemMediaProps) {
  return (
    <div
      data-slot="item-media"
      data-variant={variant}
      className={cn('flex shrink-0 items-center justify-center', media[variant], className)}
      {...props}
    />
  );
}

/** The words of the row. It takes the room that is left. */
function ItemContent({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="item-content" className={cn('flex min-w-0 flex-1 basis-32 flex-col gap-0.5', className)} {...props} />;
}

/** The name of the row. */
function ItemTitle({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="item-title" className={cn('leading-snug font-medium wrap-anywhere', className)} {...props} />;
}

/** A second line under the title. */
function ItemDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-slot="item-description" className={cn('line-clamp-2 text-muted-foreground wrap-anywhere', className)} {...props} />;
}

/** Buttons, switches or a value at the end of the row. */
function ItemActions({ className, ...props }: ComponentProps<'div'>) {
  return <div data-slot="item-actions" className={cn('ms-auto flex shrink-0 items-center gap-2', className)} {...props} />;
}

export { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle };
