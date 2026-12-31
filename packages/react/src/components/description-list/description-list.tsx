'use client';

import { useMemo, type ComponentProps, type RefCallback } from 'react';
import { motion } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

export type DescriptionListLayout = 'responsive' | 'stacked' | 'side';

const layouts: Record<DescriptionListLayout, string> = {
  responsive:
    '@md:grid-cols-[minmax(0,12rem)_minmax(0,1fr)] @md:[&>dd]:col-start-2 @md:[&>dt:not(:first-child)]:mt-3 @md:[&>dt+dd]:mt-3 @md:[&>dt:first-child+dd]:mt-0',
  stacked: '',
  side: 'grid-cols-[minmax(0,2fr)_minmax(0,3fr)] [&>dd]:col-start-2 [&>dt:not(:first-child)]:mt-3 [&>dt+dd]:mt-3 [&>dt:first-child+dd]:mt-0',
};

/** Words that move on their own, and words no reader hears. */
const notOurs = '[aria-hidden="true"], [data-ghost], [data-slot=swap], [data-slot=number-ticker]';

/** The words of a value that only this list would show a change in. */
function words(details: Element): string {
  const walker = document.createTreeWalker(details, NodeFilter.SHOW_TEXT);
  let text = '';
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const skip = node.parentElement?.closest(notOurs);
    if (!skip || !details.contains(skip)) text += node.textContent;
  }
  return text;
}

/**
 * Shows which value changed: the new one rises into its place. It watches the
 * page, so it works whatever keeps your data, and it stays still while you type.
 * Only new words count, so a picture that loads inside a value moves nothing.
 */
const watchValues: RefCallback<HTMLDListElement> = (list) => {
  if (!list) return;
  const said = new WeakMap<Element, string>();
  const read = (): HTMLElement[] =>
    [...list.querySelectorAll<HTMLElement>('[data-slot=description-details]')].filter((details) => {
      const before = said.get(details);
      const now = words(details);
      said.set(details, now);
      return before !== undefined && before !== now;
    });
  read();
  const observer = new MutationObserver(() => {
    for (const details of read()) {
      if (details.contains(document.activeElement)) continue;
      motion(details, { opacity: [0.2, 1] }, { duration: 120 });
      // It comes up out of its own line: the window stays still while the words rise into it.
      motion(
        details,
        { translate: ['0 70%', '0 0'], clipPath: ['inset(-2px -2px 70% -2px)', 'inset(-2px -2px -2px -2px)'] },
        { spring: 'pop' },
      );
    }
  });
  observer.observe(list, { subtree: true, childList: true, characterData: true });
  return () => observer.disconnect();
};

export interface DescriptionListProps extends ComponentProps<'dl'> {
  /**
   * `responsive` puts term and value side by side when the list itself is wide
   * enough, and stacks them when it is not.
   * @default 'responsive'
   */
  layout?: DescriptionListLayout;
}

/** Names and their values: the facts about one order, customer or product. */
function DescriptionList({ layout = 'responsive', className, ref, ...props }: DescriptionListProps) {
  const both = useMemo(() => mergeRefs(watchValues, ref), [ref]);
  return (
    <div data-slot="description-list-container" className="@container w-full min-w-0">
      <dl
        ref={both}
        data-slot="description-list"
        data-layout={layout}
        className={cn(
          'grid grid-cols-[minmax(0,1fr)] items-baseline gap-x-6 text-sm [&>dd]:mt-0.5 [&>dt]:col-start-1 [&>dt:not(:first-child)]:mt-4',
          layouts[layout],
          className,
        )}
        {...props}
      />
    </div>
  );
}

/** The name of a fact. */
function DescriptionTerm({ className, ...props }: ComponentProps<'dt'>) {
  return <dt data-slot="description-term" className={cn('text-muted-foreground wrap-anywhere', className)} {...props} />;
}

/** Its value. A term can have several. */
function DescriptionDetails({ className, ...props }: ComponentProps<'dd'>) {
  return <dd data-slot="description-details" className={cn('min-w-0 text-foreground wrap-anywhere', className)} {...props} />;
}

export { DescriptionDetails, DescriptionList, DescriptionTerm };
