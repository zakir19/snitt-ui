import { Children, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

export interface WorkingTextProps extends ComponentProps<'span'> {
  /**
   * Whether the work it names is still going on. When it is not, the text is
   * plain text.
   * @default true
   */
  active?: boolean;
  /**
   * How often the cut goes through the words, from one to three. It then rests,
   * so nothing moves for ever.
   * @default 3
   */
  times?: 1 | 2 | 3;
}

/** The words as one text, when there is nothing but words. */
function wordsOf(children: ReactNode): string | undefined {
  const parts = Children.toArray(children);
  return parts.every((part) => typeof part === 'string' || typeof part === 'number') ? parts.join('') : undefined;
}

/**
 * A short status such as “Thinking”, with a cut that travels through it. The
 * letters part where it is and close behind it, and what it has passed is in ink.
 */
function WorkingText({ active = true, times = 3, className, style, children, ...props }: WorkingTextProps) {
  // A new step gets its own cuts.
  const step = wordsOf(children);
  return (
    <span
      data-slot="working-text"
      data-active={active || undefined}
      className={cn('relative inline-block max-w-full', className)}
      style={{ '--snitt-times': times, ...style } as CSSProperties}
      {...props}
    >
      <span key={active ? step : 'done'} className={cn('inline-block max-w-full', active && 'snitt-cut-before')}>
        {children}
      </span>
      {active ? (
        <span
          key={`${step} after`}
          aria-hidden="true"
          data-slot="working-text-ahead"
          // Written by the stylesheet, so the page has the words once: for search, for copying and for tests.
          data-words={step}
          className="before:content-[attr(data-words)] pointer-events-none absolute inset-0 snitt-cut-after text-muted-foreground select-none motion-reduce:hidden forced-colors:hidden"
        >
          {step === undefined ? children : null}
        </span>
      ) : null}
    </span>
  );
}

export { WorkingText };
