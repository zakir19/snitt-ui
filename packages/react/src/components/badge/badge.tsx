'use client';

import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import {
  Children,
  cloneElement,
  isValidElement,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, pickLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';
import { Swap } from '../swap/swap.tsx';

export type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'info' | 'destructive';
export type BadgeVariant = 'solid' | 'soft' | 'outline';

const defaultLabels = defineLabels({ new: { other: '{count} new' } });

const badgeVariants = cva(
  [
    'inline-flex h-6 max-w-full min-w-0 shrink-0 items-center gap-1 overflow-hidden rounded-md border border-transparent px-2 text-xs font-medium whitespace-nowrap',
    'transition-[background-color,border-color,color] duration-200',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-3.5',
    // As a link or button it can be used, so it says so.
    '[a&]:sn-focus [a&]:underline-offset-2 [a&]:hover:underline [button&]:sn-focus [button&]:sn-press [button&]:cursor-pointer',
  ],
  {
    variants: {
      variant: { solid: '', soft: '', outline: 'bg-transparent' } satisfies Record<BadgeVariant, string>,
      tone: {
        neutral: '',
        primary: '',
        success: '',
        warning: '',
        info: '',
        destructive: '',
      } satisfies Record<BadgeTone, string>,
    },
    compoundVariants: [
      { variant: 'solid', tone: 'neutral', class: 'bg-foreground text-background' },
      { variant: 'solid', tone: 'primary', class: 'bg-primary text-primary-foreground' },
      { variant: 'solid', tone: 'success', class: 'bg-success text-success-foreground' },
      { variant: 'solid', tone: 'warning', class: 'bg-warning text-warning-foreground' },
      { variant: 'solid', tone: 'info', class: 'bg-info text-info-foreground' },
      { variant: 'solid', tone: 'destructive', class: 'bg-destructive text-destructive-foreground' },
      { variant: 'soft', class: 'bg-block text-secondary-foreground' },
      { variant: 'outline', tone: 'neutral', class: 'border-border text-foreground' },
      { variant: 'outline', tone: 'primary', class: 'border-primary-edge text-primary-ink' },
      { variant: 'outline', tone: 'success', class: 'border-success-edge text-success-ink' },
      { variant: 'outline', tone: 'warning', class: 'border-warning-edge text-warning-ink' },
      { variant: 'outline', tone: 'info', class: 'border-info-edge text-info-ink' },
      { variant: 'outline', tone: 'destructive', class: 'border-destructive-edge text-destructive-ink' },
    ],
    defaultVariants: { variant: 'soft', tone: 'neutral' },
  },
);

/**
 * The soft look of a status. The words are in ordinary ink on an ordinary block, and
 * a mark in front has the colour. Its shape differs too, so the tones can be told
 * apart without seeing colour. An icon or a `BadgeDot` takes its place.
 */
const MARKS: Record<Exclude<BadgeTone, 'neutral'>, string> = {
  primary: '[--badge-mark:var(--color-primary-ink)] [--badge-shape:inset(6%_round_2px)]',
  success: '[--badge-mark:var(--color-success-ink)] [--badge-shape:circle(50%)]',
  info: '[--badge-mark:var(--color-info-ink)] [--badge-shape:inset(28%_0_round_1px)]',
  warning: '[--badge-mark:var(--color-warning-ink)] [--badge-shape:polygon(50%_4%,100%_94%,0_94%)]',
  destructive: '[--badge-mark:var(--color-destructive-ink)] [--badge-shape:polygon(50%_0,100%_50%,50%_100%,0_50%)]',
};
const QUIET =
  'bg-block text-secondary-foreground [&_svg]:text-(--badge-mark) not-has-[svg,[data-slot=badge-dot]]:before:size-2 not-has-[svg,[data-slot=badge-dot]]:before:shrink-0 not-has-[svg,[data-slot=badge-dot]]:before:bg-(--badge-mark) not-has-[svg,[data-slot=badge-dot]]:before:[clip-path:var(--badge-shape)] forced-colors:before:forced-color-adjust-none';

interface BadgeStyleProps {
  /**
   * What it means. Say it in the words too, never with colour alone.
   * @default 'neutral'
   */
  tone?: BadgeTone;
  /**
   * How much it stands out.
   * @default 'soft'
   */
  variant?: BadgeVariant;
  className?: string;
}

export interface BadgeProps extends BadgeStyleProps, Omit<ComponentProps<'span'>, 'className'> {
  /** Another element to be, such as your router’s link. */
  render?: ReactElement;
}

/**
 * Makes the words roll over when they change, while the badge takes their new
 * width. Neighbouring pieces of text stay one piece, so their spaces survive.
 */
function rolling(children: ReactNode): ReactNode {
  const parts: ReactNode[] = [];
  let words = '';
  const flush = (): void => {
    if (!words) return;
    // Only a long text may end in an ellipsis. A short one would show dots for a
    // moment while the badge is still growing to fit it.
    const long = words.length > 20;
    parts.push(
      <Swap key={`words-${parts.length}`} value={words} className={long ? 'min-w-0 *:min-w-0' : undefined}>
        <span className={long ? 'truncate' : undefined}>{words}</span>
      </Swap>,
    );
    words = '';
  };
  for (const child of Children.toArray(children)) {
    if (typeof child === 'string' || typeof child === 'number') words += child;
    else {
      flush();
      parts.push(child);
    }
  }
  flush();
  return parts;
}

/**
 * A short word about the thing beside it: a status, a type, a plan. Its words
 * roll over when they change.
 */
function Badge({ tone, variant, className, render, ref, children, ...props }: BadgeProps) {
  return useRender({
    defaultTagName: 'span',
    render: render as useRender.RenderProp,
    ref,
    props: {
      'data-slot': 'badge',
      className: cn(badgeVariants({ tone, variant }), (variant ?? 'soft') === 'soft' && tone && tone !== 'neutral' && [MARKS[tone], QUIET], className),
      children: rolling(children),
      ...props,
    },
  });
}

/** A dot before the word, to find a status quickly in a long list. */
function BadgeDot({ className, ...props }: ComponentProps<'span'>) {
  return (
    <span
      aria-hidden="true"
      data-slot="badge-dot"
      className={cn('size-2 shrink-0 border-4 border-(--badge-mark,currentColor) [clip-path:var(--badge-shape,circle(50%))]', className)}
      {...props}
    />
  );
}

export interface CountBadgeProps extends BadgeStyleProps, Omit<ComponentProps<'span'>, 'className' | 'children'> {
  /** How many. When it changes the digits roll, and it bumps once if it grew. */
  count: number;
  /**
   * Above this it shows as, for example, `99+`.
   * @default 99
   */
  max?: number;
  /**
   * Keeps the badge when the count is zero.
   * @default false
   */
  showZero?: boolean;
  /** What screen readers hear, for example “3 items in your cart”. Without it: “3 new”. */
  label?: string;
  /**
   * The button or icon the count sits on. Its corner is cut away around the
   * count, and the count becomes its description.
   */
  children?: ReactNode;
}

/** A number on a button or beside a word: unread messages, items in a cart. */
function CountBadge({
  count,
  max = 99,
  showZero = false,
  label,
  tone = 'primary',
  variant = 'solid',
  className,
  children,
  ref: given,
  ...props
}: CountBadgeProps) {
  const locale = useLocale();
  const labels = useLabels('badge', defaultLabels);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  const both = useMemo(() => mergeRefs(ref, given), [given]);
  const shown = count > 0 || showZero;

  // While it leaves, it keeps showing what it last said.
  const [last, setLast] = useState(count);
  if (shown && last !== count) setLast(count);
  const value = shown ? count : last;

  const previous = useRef(count);
  const bumped = useRef(0);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = count;
    const now = performance.now();
    // Appearing has its own movement, and a burst of messages bumps once.
    if (!ref.current || count <= before || before <= 0 || now - bumped.current < 1000) return;
    bumped.current = now;
    motion(ref.current, { scale: ['1.25', '1'] }, { spring: 'loose' });
  }, [count]);

  const over = value > max;
  const number = Math.min(value, max);
  const length = numberFormat(locale).format(number).length + (over ? 1 : 0);
  const width = `max(1.125rem, ${(length * 0.4375 + 0.5).toFixed(4)}rem)`;
  // Filled here rather than by `fillLabel`, which cannot write the plus after the number.
  const spoken = label ?? pickLabel(locale, labels.new, number).replace('{count}', `${numberFormat(locale).format(number)}${over ? '+' : ''}`);
  const anchored = children !== undefined && children !== null;

  const badge = (
    <span
      ref={both}
      data-slot="count-badge"
      data-hidden={shown ? undefined : ''}
      aria-hidden={anchored || !shown ? true : undefined}
      className={cn(
        badgeVariants({ tone, variant }),
        'h-4.5 w-(--snitt-count) justify-center gap-0 rounded-full px-0 text-[0.6875rem] leading-none tabular-nums',
        '[transition:width_var(--spring-pop),scale_var(--spring-pop),opacity_120ms,visibility_120ms,background-color_200ms]',
        'data-hidden:invisible data-hidden:scale-60 data-hidden:opacity-0 motion-reduce:data-hidden:scale-100',
        // It grows outwards from the corner, so a long count does not creep over the icon.
        anchored && 'pointer-events-none absolute max-w-none inset-s-[calc(100%-0.875rem)] top-[calc(0.25rem-0.5625rem)] z-1',
        anchored && variant === 'outline' && 'bg-card',
        className,
      )}
      {...props}
      style={{ '--snitt-count': width, ...props.style } as CSSProperties}
    >
      {label && !anchored ? <span className="sr-only">{spoken}</span> : null}
      <span aria-hidden={label && !anchored ? true : undefined} className="inline-flex">
        <NumberTicker value={number} />
        {over ? <span>+</span> : null}
      </span>
    </span>
  );

  if (!anchored) return badge;

  const described =
    shown && isValidElement<{ 'aria-describedby'?: string }>(children)
      ? cloneElement(children, {
          'aria-describedby': [children.props['aria-describedby'], id].filter(Boolean).join(' '),
        })
      : children;

  return (
    <span data-slot="count-anchor" className="relative inline-flex shrink-0">
      <span
        className="snitt-badge-notch inline-flex"
        style={
          {
            '--snitt-notch-w': shown ? `calc(${width} + 4px)` : '0px',
            '--snitt-notch-h': shown ? '1.375rem' : '0px',
            // Stays put while the gap closes, so it shrinks towards the middle of the count.
            '--snitt-notch-end': `calc(0.875rem - ${width} / 2)`,
          } as CSSProperties
        }
      >
        {described}
      </span>
      {badge}
      {shown ? (
        <span id={id} className="sr-only">
          {spoken}
        </span>
      ) : null}
    </span>
  );
}

export { Badge, BadgeDot, badgeVariants, CountBadge };
