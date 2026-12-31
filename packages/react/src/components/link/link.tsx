'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva } from 'class-variance-authority';
import { ArrowUpRightIcon } from 'lucide-react';
import type { ComponentProps, PointerEvent, ReactElement } from 'react';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export type LinkVariant = 'inline' | 'standalone';

const linkVariants = cva('snitt-link sn-focus group/link focus-visible:rounded-sm', {
  variants: {
    variant: {
      inline: 'text-primary-ink',
      // Out of running text it needs no line at rest, and a taller target.
      standalone:
        'inline-flex w-fit items-center gap-1 py-1 text-sm font-medium text-foreground [--snitt-thin:transparent]',
    } satisfies Record<LinkVariant, string>,
  },
  defaultVariants: { variant: 'inline' },
});

const defaultLabels = { external: 'external site', newTab: 'opens in a new tab' };

/** An address with its own host. Relative ones stay in this app. */
const OUTSIDE = /^(?:https?:)?\/\//i;

export interface LinkProps extends Omit<ComponentProps<'a'>, 'className'> {
  /**
   * `inline` sits in a sentence and is always underlined. `standalone` is for a
   * link on its own line, which gets its underline on hover.
   * @default 'inline'
   */
  variant?: LinkVariant;
  /**
   * Marks the link as leaving your site, with an arrow and words for screen
   * readers. By default every full `https://` address is treated that way.
   */
  external?: boolean;
  /** Your router’s link, for example `render={<RouterLink to="/orders" />}`. */
  render?: ReactElement;
  className?: string;
}

/**
 * The line grows from the side the pointer came in and leaves by the side it
 * went out. It is only turned round while it is whole or gone, never halfway.
 */
function aim(event: PointerEvent<HTMLElement>): void {
  const link = event.currentTarget;
  if (link.getAnimations().length) return;
  const { left, width } = link.getBoundingClientRect();
  link.dataset.from = event.clientX < left + width / 2 ? 'left' : 'right';
}

/** Takes you somewhere else. For something that happens here, use `Button`. */
function Link({ variant, external, render, ref, href, target, rel, className, children, ...props }: LinkProps) {
  const labels = useLabels('link', defaultLabels);
  const outside = external ?? (typeof href === 'string' && OUTSIDE.test(href));
  const note = target === '_blank' ? labels.newTab : outside ? labels.external : undefined;

  return useRender({
    defaultTagName: 'a',
    render: render as useRender.RenderProp,
    ref,
    props: mergeProps<'a'>(
      {
        className: cn(linkVariants({ variant }), className),
        onPointerEnter: aim,
        onPointerLeave: aim,
      },
      {
        ...props,
        ...(href === undefined ? null : { href }),
        target,
        rel: rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined),
        children: (
          <>
            {children}
            {outside ? (
              <ArrowUpRightIcon
                aria-hidden="true"
                className="ms-0.5 inline size-[0.9em] shrink-0 align-[-0.08em] [transition:translate_var(--spring-pop)] group-hover/link:-translate-y-px group-hover/link:translate-x-px motion-reduce:transition-none rtl:-scale-x-100 rtl:group-hover/link:-translate-x-px"
              />
            ) : null}
            {note ? <span className="sr-only">{` (${note})`}</span> : null}
          </>
        ),
        // Base UI's merge keeps our class and handlers beside the caller's.
        ...{ 'data-slot': 'link', 'data-variant': variant ?? 'inline' },
      },
    ),
  });
}

export { Link, linkVariants };
