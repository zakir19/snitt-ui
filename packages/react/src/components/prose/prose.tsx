import type { ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';

export type ProseSize = 'sm' | 'default' | 'lg';

export interface ProseProps extends ComponentProps<'div'> {
  /**
   * `default` grows a little in a wide container and shrinks in a narrow one.
   * `sm` suits sidebars and chat, `lg` long reads.
   * @default 'default'
   */
  size?: ProseSize;
}

/**
 * Styles plain HTML, such as the body of an article from a CMS or converted
 * Markdown. Add `data-not-prose` to a child that should be left alone.
 */
function Prose({ size = 'default', className, ...props }: ProseProps) {
  return <div data-slot="prose" data-size={size} className={cn('snitt-prose', className)} {...props} />;
}

export { Prose };
