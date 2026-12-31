'use client';

import { useLayoutEffect, useMemo, useRef, type ComponentProps } from 'react';
import { travel } from '../../lib/motion.ts';
import { mergeRefs } from '../../lib/refs.ts';
import { cn } from '../../lib/utils.ts';

/**
 * Follows the height of its content with a spring. For anything that changes
 * size while people look at it: search results, a step in a form, a tab panel.
 */
function AutoHeight({ className, children, ref, ...props }: ComponentProps<'div'>) {
  const outerRef = useRef<HTMLDivElement>(null);
  const outerRefs = useMemo(() => mergeRefs(outerRef, ref), [ref]);
  const innerRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;
    let height = inner.offsetHeight;
    let width = inner.offsetWidth;

    // The observer runs after layout and before paint, so the jump to the new
    // height is never seen.
    const observer = new ResizeObserver(() => {
      const next = inner.offsetHeight;
      const resized = inner.offsetWidth !== width;
      width = inner.offsetWidth;
      if (next === height) return;
      // Text that wraps differently in a window of another size did not change.
      if (resized) {
        height = next;
        for (const animation of outer.getAnimations()) animation.cancel();
        outer.style.overflow = '';
        return;
      }
      // With border-box, `height` includes padding and border given to the box itself.
      const style = getComputedStyle(outer);
      const around =
        style.boxSizing === 'border-box'
          ? [style.paddingTop, style.paddingBottom, style.borderTopWidth, style.borderBottomWidth].reduce(
              (sum, length) => sum + Number.parseFloat(length),
              0,
            )
          : 0;
      const animation = travel(outer, 'height', [height - next], { spring: 'settle', rest: next + around });
      height = next;
      if (!animation) return;
      // Clipping all the time would cut off focus rings near the edge.
      outer.style.overflow = 'clip';
      const release = (): void => {
        if (outer.getAnimations().length === 0) outer.style.overflow = '';
      };
      animation.finished.then(release, () => undefined);
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={outerRefs} data-slot="auto-height" className={cn('min-w-0', className)} {...props}>
      {/* flow-root keeps margins of the first and last child inside the measurement. */}
      <div ref={innerRef} className="flow-root">
        {children}
      </div>
    </div>
  );
}

export { AutoHeight };
