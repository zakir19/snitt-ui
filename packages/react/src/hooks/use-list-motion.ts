'use client';

import { useCallback, useLayoutEffect, useRef, type RefCallback } from 'react';
import { glideFrom, motion, type SpringName, type SpringSettings } from '../lib/motion.ts';

export interface ListMotionOptions {
  /** @default true */
  enabled?: boolean;
  /** The spring for items that move out of the way. */
  spring?: SpringName | SpringSettings;
  /**
   * The side of the list that places are counted from. With `right`, what stays
   * against the right edge does not move when something is added in front of it.
   * @default 'left'
   */
  anchor?: 'left' | 'right';
}

interface Place {
  /** Distance from the side the list is anchored to. */
  side: number;
  top: number;
  width: number;
  height: number;
  /** The widths of a table row's cells, which only hold inside the table. */
  cells?: number[];
}

/**
 * Animates a list when items are added, removed or change order. Put the ref on
 * the element whose children are the items, and give that element `relative`.
 *
 *   const list = useListMotion<HTMLUListElement>();
 *   <ul ref={list} className="relative">…</ul>
 *
 * It watches the DOM, so it works with any state library. A removed item leaves
 * as an inert copy; the real one is gone the moment React removes it.
 *
 * Never call it from an inline ref: that attaches again on every render and
 * forgets where everything was. To keep a ref of your own as well, use
 * `useMemo(() => mergeRefs(own, list), [list])`.
 */
export function useListMotion<T extends HTMLElement>({
  enabled = true,
  spring = 'move',
  anchor = 'left',
}: ListMotionOptions = {}): RefCallback<T> {
  const settings = useRef({ enabled, spring });
  useLayoutEffect(() => {
    settings.current = { enabled, spring };
  });

  return useCallback((list: T | null) => {
    if (!list) return;
    const fromRight = anchor === 'right';
    const places = new Map<HTMLElement, Place>();
    const placeOf = (item: HTMLElement): Place => ({
      side: fromRight ? list.clientWidth - item.offsetLeft - item.offsetWidth : item.offsetLeft,
      top: item.offsetTop,
      width: item.offsetWidth,
      height: item.offsetHeight,
      cells: item instanceof HTMLTableRowElement ? [...item.cells].map((cell) => cell.offsetWidth) : undefined,
    });
    const items = (): HTMLElement[] =>
      [...list.children].filter(
        (child): child is HTMLElement => child instanceof HTMLElement && !child.hasAttribute('data-ghost'),
      );
    const remember = (): void => {
      places.clear();
      for (const item of items()) places.set(item, placeOf(item));
    };

    const leave = (item: HTMLElement, place: Place): void => {
      const ghost = item.cloneNode(true) as HTMLElement;
      ghost.setAttribute('aria-hidden', 'true');
      ghost.setAttribute('data-ghost', '');
      ghost.inert = true;
      ghost.querySelectorAll('[id]').forEach((node) => node.removeAttribute('id'));
      ghost.removeAttribute('id');
      Object.assign(ghost.style, {
        position: 'absolute',
        margin: '0',
        [anchor]: `${place.side}px`,
        top: `${place.top}px`,
        width: `${place.width}px`,
        height: `${place.height}px`,
        pointerEvents: 'none',
        // Under the neighbours that move into its place, but not under the list itself.
        zIndex: '-1',
      });
      list.style.isolation = 'isolate';
      if (place.cells) {
        Object.assign(ghost.style, { display: 'table', tableLayout: 'fixed' });
        ghost.querySelectorAll<HTMLElement>(':scope > td, :scope > th').forEach((cell, at) => {
          Object.assign(cell.style, { boxSizing: 'border-box', width: `${place.cells?.[at] ?? 0}px` });
        });
      }
      list.append(ghost);
      const animation = motion(ghost, { opacity: [1, 0], scale: ['1', '0.94'] }, { duration: 110, fill: 'forwards' });
      const finish = (): void => {
        ghost.remove();
        if (!list.querySelector(':scope > [data-ghost]')) list.style.isolation = '';
      };
      if (animation) animation.finished.then(finish, finish);
      else finish();
    };

    remember();
    const observer = new MutationObserver((records) => {
      const real = records.some((record) =>
        [...record.addedNodes, ...record.removedNodes].some(
          (node) => node instanceof HTMLElement && !node.hasAttribute('data-ghost'),
        ),
      );
      if (!real) return;
      if (settings.current.enabled) {
        const before = new Map(places);
        const now = new Set(items());
        for (const [item, place] of before) if (!now.has(item)) leave(item, place);
        for (const item of now) {
          const old = before.get(item);
          const next = placeOf(item);
          if (old) {
            const x = fromRight ? next.side - old.side : old.side - next.side;
            // The width of the list may be a fraction while it moves, so one pixel is only rounding.
            glideFrom(item, { x: fromRight && Math.abs(x) <= 1 ? 0 : x, y: old.top - next.top }, { spring: settings.current.spring });
          }
          else motion(item, { opacity: [0, 1], scale: ['0.94', '1'] }, { spring: 'pop' });
        }
      }
      remember();
    });
    observer.observe(list, { childList: true });
    // Items also move when the list is resized or one of them grows. That is
    // not a change of order, so only the positions are updated.
    const size = new ResizeObserver(remember);
    size.observe(list);
    return () => {
      observer.disconnect();
      size.disconnect();
    };
  }, [anchor]);
}
