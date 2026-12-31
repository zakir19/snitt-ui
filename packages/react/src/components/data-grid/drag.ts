import { flushSync } from 'react-dom';
import { travel } from '../../lib/motion.ts';

/** How far the pointer has to go before a press on a name becomes a drag. */
const SLOP = 6;

/**
 * Drags a column by its header. The column comes loose and follows the pointer
 * while the others step aside, and on release everything travels to its place.
 */
export function dragColumn(
  event: PointerEvent,
  table: HTMLTableElement,
  id: string,
  /** The columns it can move among, in the order they are now. */
  group: string[],
  commit: (order: string[]) => void,
): void {
  const handle = event.target as HTMLElement;
  if (event.button !== 0 || event.pointerType === 'touch' || group.length < 2) return;
  const startX = event.clientX;
  const cellsOf = (column: string): HTMLElement[] => [...table.querySelectorAll<HTMLElement>(`[data-col="${CSS.escape(column)}"]`)];
  const headOf = (column: string): HTMLElement | null => table.querySelector(`thead [data-col="${CSS.escape(column)}"]`);
  let places: { id: string; center: number; width: number }[] | undefined;
  let order = group;

  const move = (next: PointerEvent): void => {
    const dx = next.clientX - startX;
    if (!places) {
      if (Math.abs(dx) < SLOP) return;
      places = group.map((column) => {
        const box = headOf(column)!.getBoundingClientRect();
        return { id: column, center: box.left + box.width / 2, width: box.width };
      });
      table.dataset.dragging = '';
      for (const cell of cellsOf(id)) cell.dataset.lifted = '';
    }
    const own = places.find((place) => place.id === id)!;
    const center = own.center + dx;
    const shifted = places.map((place) => {
      let shift = 0;
      if (place.id !== id) {
        if (place.center > own.center && place.center < center) shift = -own.width;
        else if (place.center < own.center && place.center > center) shift = own.width;
        for (const cell of cellsOf(place.id)) cell.style.translate = `${shift}px 0`;
      }
      return { id: place.id, at: place.id === id ? center : place.center + shift };
    });
    for (const cell of cellsOf(id)) cell.style.translate = `${dx}px 0`;
    const rtl = getComputedStyle(table).direction === 'rtl';
    order = shifted.sort((a, b) => (rtl ? b.at - a.at : a.at - b.at)).map((place) => place.id);
  };

  const finish = (keep: boolean): void => {
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', up);
    window.removeEventListener('pointercancel', cancel);
    window.removeEventListener('keydown', key, true);
    if (!places) return;
    // The press that ends a drag is not a click on the name.
    const swallow = (click: Event): void => click.stopPropagation();
    handle.addEventListener('click', swallow, { capture: true, once: true });
    setTimeout(() => handle.removeEventListener('click', swallow, true), 0);

    const before = new Map(group.map((column) => [column, headOf(column)!.getBoundingClientRect().left]));
    delete table.dataset.dragging;
    for (const column of group) {
      for (const cell of cellsOf(column)) {
        cell.style.translate = '';
        delete cell.dataset.lifted;
      }
    }
    if (keep && order.join() !== group.join()) flushSync(() => commit(order));
    for (const column of group) {
      const head = headOf(column);
      if (!head) continue;
      const distance = before.get(column)! - head.getBoundingClientRect().left;
      for (const cell of cellsOf(column)) travel(cell, 'translate', [distance, 0], { spring: 'move' });
    }
  };
  const up = (): void => finish(true);
  const cancel = (): void => finish(false);
  const key = (pressed: KeyboardEvent): void => {
    if (pressed.key !== 'Escape') return;
    pressed.preventDefault();
    pressed.stopPropagation();
    finish(false);
  };

  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', cancel);
  window.addEventListener('keydown', key, true);
}
