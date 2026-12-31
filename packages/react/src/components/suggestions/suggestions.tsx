'use client';

import type { ComponentProps } from 'react';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { cn } from '../../lib/utils.ts';
import { Button, type ButtonProps } from '../button/button.tsx';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { suggestions: 'Suggestions' };

export interface SuggestionsProps extends ComponentProps<'div'> {
  /**
   * `horizontal` is a row of chips that wraps. `vertical` is one block with a
   * row for each, for longer questions.
   * @default 'horizontal'
   */
  orientation?: 'horizontal' | 'vertical';
}

/** Things to ask, to start a chat or to carry it on. */
function Suggestions({ orientation = 'horizontal', className, ...props }: SuggestionsProps) {
  const labels = useLabels('suggestions', defaultLabels);
  return (
    <div
      role="group"
      aria-label={labels.suggestions}
      data-slot="suggestions"
      data-orientation={orientation}
      className={cn(
        'isolate min-w-0 transition-opacity duration-150 starting:opacity-0',
        orientation === 'vertical' ? 'w-full sn-cut-y' : 'flex flex-wrap gap-2',
        className,
      )}
      {...props}
    />
  );
}

export interface SuggestionProps extends Omit<ButtonProps, 'onSelect' | 'value'> {
  /** The words to send or to put in the message box. */
  suggestion: string;
  /** Called with the words when it is chosen. Send them, or fill them in. */
  onSelect?: (suggestion: string) => void;
}

/** A copy of the chip drops towards the message box, where its words are going. */
function drop(chip: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const box = chip.getBoundingClientRect();
  const ghost = chip.cloneNode(true) as HTMLElement;
  ghost.setAttribute('aria-hidden', 'true');
  ghost.setAttribute('data-ghost', '');
  ghost.removeAttribute('id');
  ghost.inert = true;
  Object.assign(ghost.style, {
    position: 'fixed',
    margin: '0',
    left: `${box.left}px`,
    top: `${box.top}px`,
    width: `${box.width}px`,
    height: `${box.height}px`,
    pointerEvents: 'none',
    zIndex: '50',
  });
  document.body.append(ghost);
  // The words leave the chip, which fills again once they are gone.
  motion(chip, { opacity: [0, 0, 1] }, { duration: 420 });
  const fall = motion(ghost, { translate: ['0px 0px', '0px 28px'], scale: ['1', '0.94'], opacity: [0.9, 0] }, { duration: 240, fill: 'forwards' });
  const done = (): void => ghost.remove();
  if (fall) fall.finished.then(done, done);
  else done();
}

/** One thing to ask. */
function Suggestion({ suggestion, onSelect, onClick, variant = 'outline', size = 'sm', className, children, ...props }: SuggestionProps) {
  return (
    <Button
      data-slot="suggestion"
      variant={variant}
      size={size}
      className={cn(
        'h-auto min-h-8 max-w-full py-1 text-start whitespace-normal pointer-coarse:min-h-11',
        // In a block, the pressed row comes loose from the others.
        'in-data-[orientation=vertical]:w-full in-data-[orientation=vertical]:rounded-lg in-data-[orientation=vertical]:justify-start in-data-[orientation=vertical]:border-transparent in-data-[orientation=vertical]:bg-block in-data-[orientation=vertical]:py-2 in-data-[orientation=vertical]:text-secondary-foreground in-data-[orientation=vertical]:active:sn-loose in-data-[orientation=vertical]:not-aria-disabled:hover:bg-block-hover',
        className,
      )}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        const chip = event.currentTarget as HTMLElement;
        if (!chip.closest('[data-orientation=vertical]')) drop(chip);
        onSelect?.(suggestion);
      }}
      {...props}
    >
      {/* The words may run the other way from the page around them. */}
      {children ?? (
        // Their own direction for the order of the words, the page's for the side they start on.
        <bdi className="[text-align:-webkit-match-parent] supports-[text-align:match-parent]:[text-align:match-parent]">{suggestion}</bdi>
      )}
    </Button>
  );
}

export { Suggestion, Suggestions };
