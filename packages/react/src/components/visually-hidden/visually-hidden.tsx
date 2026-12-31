'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import type { ComponentProps, MouseEvent, ReactElement } from 'react';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

export interface VisuallyHiddenProps extends Omit<ComponentProps<'span'>, 'className'> {
  /** Another element instead of a `span`, for example `render={<h2 />}`. */
  render?: ReactElement;
  className?: string;
}

/** Text that screen readers get and the eye does not. */
function VisuallyHidden({ render, ref, className, ...props }: VisuallyHiddenProps) {
  return useRender({
    defaultTagName: 'span',
    render: render as useRender.RenderProp,
    ref,
    props: { 'data-slot': 'visually-hidden', className: cn('sr-only', className), ...props },
  });
}

const defaultLabels = { skip: 'Skip to content' };

export interface SkipLinkProps extends Omit<ComponentProps<'a'>, 'className'> {
  /**
   * The part of this page to jump to, as `#` and its id.
   * @default '#main'
   */
  href?: string;
  className?: string;
}

/**
 * The first link on a page. It waits above the top edge and drops down when it
 * gets focus, so keyboard users can pass the navigation.
 */
function SkipLink({ href = '#main', className, children, onClick, ...props }: SkipLinkProps) {
  const labels = useLabels('visually-hidden', defaultLabels);

  const jump = (event: MouseEvent<HTMLAnchorElement>): void => {
    onClick?.(event);
    if (event.defaultPrevented || !href.startsWith('#')) return;
    const target = document.getElementById(decodeURIComponent(href.slice(1)));
    if (!target) return;
    // Without this the page scrolls but focus stays behind in some browsers.
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  };

  return (
    <a
      data-slot="skip-link"
      href={href}
      onClick={jump}
      {...mergeProps<'a'>(
        {
          className: cn(
            'sn-focus fixed inset-s-3 top-3 z-50 inline-flex h-11 items-center rounded-lg border border-transparent bg-foreground px-4 text-sm font-medium text-background focus:shadow-lg',
            // Away above the edge, but still in the tab order.
            '-translate-y-[calc(100%+1rem)] [transition:translate_90ms_ease-in,border-radius_var(--spring-loose)]',
            'focus:translate-y-0 focus:rounded-loose focus:[transition:translate_var(--spring-pop),border-radius_var(--spring-loose)]',
            'motion-reduce:transition-none',
            className,
          ),
        },
        props,
      )}
    >
      {children ?? labels.skip}
    </a>
  );
}

export { SkipLink, VisuallyHidden };
