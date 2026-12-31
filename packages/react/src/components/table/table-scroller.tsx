'use client';

import { useId, useLayoutEffect, useRef, type ComponentProps } from 'react';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const defaultLabels = { region: 'Table' };

/** The box around a table. It is a tab stop with a name only while there is something to scroll. */
export function TableScroller({ className, ...props }: ComponentProps<'div'>) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  const { region } = useLabels('table', defaultLabels);

  useLayoutEffect(() => {
    const box = ref.current;
    const table = box?.querySelector('table');
    if (!box || !table) return;
    const update = (): void => {
      const scrolls = box.scrollWidth > box.clientWidth + 1 || box.scrollHeight > box.clientHeight + 1;
      const wanted = new Map<string, string>();
      // A box that has focus stays a tab stop until focus leaves, or focus would drop to the page.
      if (scrolls || document.activeElement === box) {
        wanted.set('tabindex', '0');
        wanted.set('role', 'region');
        const label = table.getAttribute('aria-label');
        const by = table.getAttribute('aria-labelledby');
        if (label) wanted.set('aria-label', label);
        else if (by) wanted.set('aria-labelledby', by);
        else if (table.caption) {
          table.caption.id ||= `${id}-caption`;
          wanted.set('aria-labelledby', table.caption.id);
        } else wanted.set('aria-label', region);
      }
      for (const name of ['tabindex', 'role', 'aria-label', 'aria-labelledby']) {
        const value = wanted.get(name);
        if (value === undefined) box.removeAttribute(name);
        else box.setAttribute(name, value);
      }
    };
    const observer = new ResizeObserver(update);
    observer.observe(box);
    observer.observe(table);
    box.addEventListener('blur', update);
    update();
    return () => {
      observer.disconnect();
      box.removeEventListener('blur', update);
    };
  }, [id, region]);

  return <div ref={ref} data-slot="table-container" className={cn('sn-focus relative w-full overflow-auto', className)} {...props} />;
}
