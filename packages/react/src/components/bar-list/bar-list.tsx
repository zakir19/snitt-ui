'use client';

import { ChevronDownIcon } from 'lucide-react';
import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';
import { useListMotion } from '../../hooks/use-list-motion.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { cn } from '../../lib/utils.ts';
import { AutoHeight } from '../auto-height/auto-height.tsx';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from '../number-ticker/number-ticker.tsx';

const defaultLabels = defineLabels({
  showAll: { other: 'Show all {count}' },
  showFewer: 'Show fewer',
  empty: 'Nothing to rank yet',
});

export interface BarListItem {
  /** Stable key. The name when you leave it out. */
  id?: string;
  /** What is ranked. It stands on the bar, and changes colour exactly as far as the bar reaches. */
  name: string;
  /** Sets the length of the bar and the place in the list. */
  value: number;
  /** Makes the whole row a link. */
  href?: string;
  /** A small picture before the name, such as a flag or a favicon. */
  icon?: ReactNode;
}

export interface BarListProps extends Omit<ComponentProps<'div'>, 'children'> {
  /** The things to rank, in any order. */
  data: readonly BarListItem[];
  /** How to write the values. */
  format?: Intl.NumberFormatOptions;
  /**
   * `value` puts the largest first. `none` keeps the order you gave.
   * @default 'value'
   */
  sort?: 'value' | 'none';
  /** How many rows show before the “Show all” button. All of them when you leave it out. */
  limit?: number;
  /** Classes for the bars, such as `bg-success`. Give the name on it its colour too: `bg-success text-success-foreground`. */
  barClassName?: string;
  /** Your translations of the built-in texts. */
  labels?: Partial<typeof defaultLabels>;
}

/** Text from an attribute does not count for `dir="auto"`, so the first letter with a direction decides here. */
const directionOf = (text: string): 'rtl' | 'ltr' => (/^[^\p{L}]*[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u.test(text) ? 'rtl' : 'ltr');

/** A ranking: names inside bars whose length shows how they compare. */
function BarList({ data, format, sort = 'value', limit, barClassName, labels, className, ...props }: BarListProps) {
  const text = useLabels('bar-list', defaultLabels, labels);
  const locale = useLocale();
  const id = useId();
  const [all, setAll] = useState(false);
  const list = useListMotion<HTMLOListElement>({ spring: 'move' });

  const ranked = sort === 'value' ? [...data].sort((a, b) => b.value - a.value) : [...data];
  const cut = limit !== undefined && ranked.length > limit;
  const shown = cut && !all ? ranked.slice(0, limit) : ranked;
  // Against the largest of all of them, so showing more does not move the bars already there.
  const largest = Math.max(0, ...ranked.map((item) => item.value));

  if (!data.length) {
    return (
      <div data-slot="bar-list" className={cn('rounded-xl bg-block px-3 py-6 text-center text-sm text-muted-foreground', className)} {...props}>
        {text.empty}
      </div>
    );
  }

  return (
    <div data-slot="bar-list" className={cn('flex w-full min-w-0 flex-col gap-1', className)} {...props}>
      <AutoHeight>
        <ol ref={list} id={id} className="relative flex flex-col gap-(--cut,2px)">
          {shown.map((item) => {
            const share = largest > 0 ? Math.max(0, item.value) / largest : 0;
            const name = (
              <>
                {item.icon ? (
                  <span aria-hidden="true" className="flex shrink-0 [&_svg]:size-4">
                    {item.icon}
                  </span>
                ) : null}
                {/* Its own direction, so a path or a product code is not reordered in a right-to-left page. */}
                <span className="truncate" dir="auto" title={item.name}>
                  {item.name}
                </span>
              </>
            );
            return (
              <li
                key={item.id ?? item.name}
                data-slot="bar-list-item"
                className={cn(
                  'group/row relative isolate grid min-h-9 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-cut bg-block pe-3 text-secondary-foreground pointer-coarse:min-h-11',
                  // The first and the last row have the full corners of the block, and so do their bars.
                  '[--above:var(--radius-cut)] [--below:var(--radius-cut)] first:rounded-t-lg first:[--above:var(--radius)] last:rounded-b-lg last:[--below:var(--radius)]',
                )}
              >
                  {/* Placed in the first column, which is what its length is measured against. Both ends are
                      named: left to itself, a positioned box runs on to the edge of the grid. */}
                  <span
                    aria-hidden="true"
                    data-slot="bar-list-bar"
                    // The whole bar seen through a window, so its length moves without any layout.
                    className={cn(
                      'absolute inset-0 col-start-1 col-end-2 row-start-1 row-end-2 flex min-w-0 items-center gap-2 px-3 text-sm font-medium text-primary-foreground [clip-path:inset(0_calc(100%-var(--share))_0_0_round_var(--above)_var(--radius-cut)_var(--radius-cut)_var(--below))] [transition:clip-path_var(--spring-move),background-color_120ms] motion-reduce:transition-[background-color] rtl:[clip-path:inset(0_0_0_calc(100%-var(--share))_round_var(--radius-cut)_var(--above)_var(--below)_var(--radius-cut))] forced-colors:end-auto forced-colors:w-(--share) forced-colors:rounded-md forced-colors:border forced-colors:border-[CanvasText] forced-colors:bg-transparent forced-colors:*:hidden forced-colors:[clip-path:none]! forced-colors:forced-color-adjust-none',
                      'bg-primary group-hover/row:bg-primary-hover',
                      barClassName,
                    )}
                    style={{ '--share': `${(share * 100).toFixed(3)}%` } as CSSProperties}
                  >
                    {/* The same name in the bar's own ink, seen only through the bar. It is drawn from an attribute, so it is not on the page twice. */}
                    {item.icon ? <span className="flex shrink-0 [&_svg]:size-4">{item.icon}</span> : null}
                    <span className="truncate before:content-[attr(data-text)]" dir={directionOf(item.name)} data-text={item.name} />
                  </span>
                {/* Not positioned, so that the link can cover the whole row. */}
                <span className="col-start-1 row-start-1 flex min-w-0 items-center self-stretch">
                  {item.href ? (
                    <a
                      href={item.href}
                      // The link covers the row, value and all.
                      className="flex min-w-0 items-center gap-2 px-3 text-sm font-medium underline-offset-4 outline-offset-0 after:absolute after:inset-0 after:z-1 after:rounded-[inherit] hover:underline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-ring focus-visible:outline-none" // lint-ok: outline - the ring is drawn on the area the link covers
                    >
                      {name}
                    </a>
                  ) : (
                    <span className="flex min-w-0 items-center gap-2 px-3 text-sm font-medium">{name}</span>
                  )}
                </span>
                <NumberTicker value={item.value} format={format} className="col-start-2 row-start-1 text-sm" />
              </li>
            );
          })}
        </ol>
      </AutoHeight>
      {cut ? (
        <button
          type="button"
          aria-expanded={all}
          aria-controls={id}
          onClick={() => setAll(!all)}
          className="sn-press sn-focus sn-target relative flex h-8 cursor-pointer items-center gap-1.5 self-start rounded-md border border-transparent px-2.5 text-sm text-muted-foreground hover:bg-accent hover:text-accent-foreground"
        >
          {all ? text.showFewer : fillLabel(locale, text.showAll, { count: ranked.length })}
          <ChevronDownIcon aria-hidden="true" className={cn('size-4 [transition:rotate_var(--spring-move)] motion-reduce:transition-none', all && 'rotate-180')} />
        </button>
      ) : null}
    </div>
  );
}

export { BarList };
