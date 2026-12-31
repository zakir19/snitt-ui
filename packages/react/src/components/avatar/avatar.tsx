'use client';

import { Avatar as AvatarPrimitive } from '@base-ui/react/avatar';
import { UserIcon } from 'lucide-react';
import {
  Children,
  createContext,
  isValidElement,
  use,
  useLayoutEffect, useMemo,
  useRef,
  type ComponentProps,
} from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { numberFormat } from '../../lib/intl.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';

export type AvatarSize = 'xs' | 'sm' | 'default' | 'lg' | 'xl';
export type AvatarTone = 'neutral' | 'primary' | 'success' | 'warning' | 'info' | 'destructive';
export type AvatarStatus = 'online' | 'away' | 'busy' | 'offline';

const defaultLabels = defineLabels({
  online: 'Online',
  away: 'Away',
  busy: 'Busy',
  offline: 'Offline',
  more: { other: '{count} more' },
});

const sizes: Record<AvatarSize, string> = {
  xs: '[--snitt-avatar-size:calc(var(--spacing)*6)]',
  sm: '[--snitt-avatar-size:calc(var(--spacing)*8)]',
  default: '[--snitt-avatar-size:calc(var(--spacing)*10)]',
  lg: '[--snitt-avatar-size:calc(var(--spacing)*12)]',
  xl: '[--snitt-avatar-size:calc(var(--spacing)*16)]',
};

/** Deeper than the status colours, so that a person never looks like an error, and dark enough for white letters. */
const tones: Record<AvatarTone, string> = {
  neutral: 'text-secondary-foreground before:bg-block',
  primary: 'text-primary-foreground before:bg-primary',
  success: 'text-white before:bg-[color-mix(in_oklab,var(--color-success),black_16%)]', // lint-ok: raw-color - white on a fill made dark enough for it
  warning: 'text-white before:bg-[color-mix(in_oklab,var(--color-warning),black_42%)]', // lint-ok: raw-color - white on a fill made dark enough for it
  info: 'text-white before:bg-[color-mix(in_oklab,var(--color-info),black_16%)]', // lint-ok: raw-color - white on a fill made dark enough for it
  destructive: 'text-white before:bg-[color-mix(in_oklab,var(--color-destructive),black_22%)]', // lint-ok: raw-color - white on a fill made dark enough for it
};

const PERSON_TONES: AvatarTone[] = ['primary', 'success', 'warning', 'info', 'destructive', 'neutral'];

/** The same name gets the same tone on every screen, on server and browser alike. */
function avatarTone(name: string): AvatarTone {
  let hash = 0x811c9dc5;
  for (const character of name.trim().toLowerCase().normalize()) {
    hash = Math.imul(hash ^ (character.codePointAt(0) ?? 0), 0x01000193) >>> 0;
  }
  return PERSON_TONES[(hash >>> 7) % PERSON_TONES.length] ?? 'neutral';
}

/**
 * The first letter of the first and the last word. A letter is what a reader
 * sees as one, so accents and scripts that use several code points stay whole.
 */
function getInitials(name: string, locale = 'en-US'): string {
  const graphemes = new Intl.Segmenter(locale, { granularity: 'grapheme' });
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  const first = words[0];
  const last = words.length > 1 ? words.at(-1) : undefined;
  const letter = (word: string | undefined): string =>
    word ? (graphemes.segment(word)[Symbol.iterator]().next().value?.segment ?? '') : '';
  return (letter(first) + letter(last)).toLocaleUpperCase(locale);
}

const AvatarContext = createContext<{ name?: string }>({});
const AvatarGroupContext = createContext<AvatarSize | undefined>(undefined);

export interface AvatarProps extends Omit<AvatarPrimitive.Root.Props, 'className'> {
  /**
   * The person or thing. It gives the initials, the tone and the name that
   * screen readers hear.
   */
  name?: string;
  /**
   * How large the picture is. Inside an `AvatarGroup` the group decides.
   * @default 'default'
   */
  size?: AvatarSize;
  /** The colour behind the initials. Without it the name picks one, always the same. */
  tone?: AvatarTone;
  className?: string;
}

/** A face, or initials when there is no picture. */
function Avatar({ name, size, tone, className, children, ...props }: AvatarProps) {
  const groupSize = use(AvatarGroupContext);
  const hasFallback = Children.toArray(children).some((child) => isValidElement(child) && child.type === AvatarFallback);
  return (
    <AvatarContext value={{ name }}>
      <AvatarPrimitive.Root
        data-slot="avatar"
        className={cn(
          'snitt-avatar sn-focus relative inline-flex size-(--snitt-avatar-size) shrink-0 rounded-full align-middle font-medium select-none',
          'before:absolute before:inset-0 before:rounded-[inherit] before:snitt-avatar-cut',
          sizes[groupSize ?? size ?? 'default'],
          tones[tone ?? (name ? avatarTone(name) : 'neutral')],
          className,
        )}
        {...props}
      >
        {hasFallback ? null : <AvatarFallback />}
        {children}
      </AvatarPrimitive.Root>
    </AvatarContext>
  );
}

export interface AvatarImageProps extends Omit<AvatarPrimitive.Image.Props, 'className'> {
  className?: string;
}

/** The picture. It fades in over the initials once it has loaded. */
function AvatarImage({ className, alt, ...props }: AvatarImageProps) {
  const { name } = use(AvatarContext);
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      alt={alt ?? name ?? ''}
      className={cn(
        'snitt-avatar-cut absolute inset-0 size-full rounded-[inherit] object-cover transition-opacity duration-200 data-starting-style:opacity-0',
        className,
      )}
      {...props}
    />
  );
}

export interface AvatarFallbackProps extends Omit<AvatarPrimitive.Fallback.Props, 'className'> {
  className?: string;
}

/** Shown without a picture: the initials of `name`, or whatever you put inside. */
function AvatarFallback({ className, children, ...props }: AvatarFallbackProps) {
  const { name } = use(AvatarContext);
  const locale = useLocale();
  const initials = name ? getInitials(name, locale) : '';
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      role={name ? 'img' : undefined}
      aria-label={name}
      className={cn(
        'snitt-avatar-cut absolute inset-0 flex items-center justify-center rounded-[inherit] border border-transparent text-[length:max(0.625rem,var(--snitt-avatar-size)*0.36)] leading-none',
        '[&_svg]:size-1/2',
        className,
      )}
      {...props}
    >
      {children ?? (initials ? <span aria-hidden="true">{initials}</span> : <UserIcon aria-hidden="true" />)}
    </AvatarPrimitive.Fallback>
  );
}

const statuses: Record<AvatarStatus, string> = {
  online: 'bg-success-edge forced-colors:bg-[CanvasText] forced-colors:forced-color-adjust-none',
  // A bite out of the disc, so it differs from online without colour.
  away: 'bg-warning-edge [mask-image:radial-gradient(circle_at_30%_30%,transparent_34%,black_38%)]',
  busy: 'bg-destructive text-destructive-foreground',
  offline: 'border-2! border-muted-foreground bg-transparent',
};

export interface AvatarBadgeProps extends ComponentProps<'span'> {
  /**
   * Whether the person is around. Each one has its own shape as well as its
   * own colour, and a spoken name.
   */
  status?: AvatarStatus;
  /** Your translations of the status names. */
  labels?: Partial<typeof defaultLabels>;
}

/** A mark in the corner, with a gap cut out of the picture around it. */
function AvatarBadge({ status, labels, className, children, ref: given, ...props }: AvatarBadgeProps) {
  const text = useLabels('avatar', defaultLabels, labels);
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(status);
  const both = useMemo(() => mergeRefs(ref, given), [given]);

  useLayoutEffect(() => {
    if (previous.current !== status && ref.current) motion(ref.current, { scale: ['0.4', '1'] }, { spring: 'loose' });
    previous.current = status;
  }, [status]);

  const content = children !== undefined && children !== null;
  return (
    <span
      ref={both}
      data-slot="avatar-badge"
      data-status={status}
      data-content={content || undefined}
      role={status ? 'img' : undefined}
      aria-label={status ? text[status] : undefined}
      className={cn(
        'absolute inset-e-0 bottom-0 z-1 flex size-(--snitt-badge) items-center justify-center rounded-full border border-transparent transition-[background-color,border-color] duration-150',
        status ? statuses[status] : 'bg-primary text-primary-foreground [&_svg]:size-[70%]',
        className,
      )}
      {...props}
    >
      {status === 'busy' && !content ? <span className="w-1/2 border-t-2 border-current" /> : children}
    </span>
  );
}

export interface AvatarGroupProps extends ComponentProps<'div'> {
  /**
   * The size of every avatar in the group.
   * @default 'default'
   */
  size?: AvatarSize;
}

/** Slides in every face that is added later. */
function slideIn(group: HTMLElement | null) {
  if (!group) return;
  const added = new MutationObserver((records) => {
    const sign = getComputedStyle(group).direction === 'rtl' ? -1 : 1;
    for (const record of records) {
      for (const child of record.addedNodes) {
        if (child instanceof HTMLElement && !child.hasAttribute('data-ghost')) {
          motion(child, { translate: [`${16 * sign}px 0px`, '0px 0px'] }, { spring: 'move' });
        }
      }
    }
  });
  added.observe(group, { childList: true });
  return () => added.disconnect();
}

/** Faces overlapping in a row. New ones slide in from the end. */
function AvatarGroup({ size = 'default', className, ref, ...props }: AvatarGroupProps) {
  const list = useListMotion<HTMLDivElement>();
  const both = useMemo(() => mergeRefs(list, slideIn, ref), [list, ref]);

  return (
    <AvatarGroupContext value={size}>
      <div
        ref={both}
        data-slot="avatar-group"
        role={props['aria-label'] || props['aria-labelledby'] ? 'group' : undefined}
        className={cn('snitt-avatar-stack relative flex w-fit max-w-full items-center', sizes[size], className)}
        {...props}
      />
    </AvatarGroupContext>
  );
}

export interface AvatarGroupCountProps extends ComponentProps<'span'> {
  /** How many people are not shown. Written as `+3` and read as “3 more”. */
  count?: number;
}

/** The last disc in a group: how many more there are. */
function AvatarGroupCount({ count, className, children, ...props }: AvatarGroupCountProps) {
  const locale = useLocale();
  const labels = useLabels('avatar', defaultLabels);
  const size = use(AvatarGroupContext) ?? 'default';
  const spoken = count === undefined ? undefined : fillLabel(locale, labels.more, { count });
  return (
    <span
      data-slot="avatar-group-count"
      role={spoken && !children ? 'img' : undefined}
      aria-label={children ? undefined : spoken}
      className={cn(
        'snitt-avatar-cut inline-flex h-(--snitt-avatar-size) min-w-(--snitt-avatar-size) shrink-0 items-center justify-center rounded-full border border-transparent bg-block text-[length:max(0.625rem,var(--snitt-avatar-size)*0.32)] font-medium text-secondary-foreground tabular-nums',
        sizes[size],
        className,
      )}
      {...props}
    >
      {children ?? (count === undefined ? null : <span aria-hidden="true">{numberFormat(locale, { signDisplay: 'always' }).format(count)}</span>)}
    </span>
  );
}

export { Avatar, AvatarBadge, AvatarFallback, AvatarGroup, AvatarGroupCount, AvatarImage, avatarTone, getInitials };
