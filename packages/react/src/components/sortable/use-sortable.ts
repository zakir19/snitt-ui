'use client';

/**
 * The engine behind Sortable and Kanban. Items are found in the DOM, so it
 * knows nothing about your data: it shows where something would land while it
 * is held, and reports the move when it is let go. Nothing renders during a
 * drag. The list is reordered once, at the end.
 *
 *   const engine = useSortableEngine({ onMove, orientation: 'vertical', messages });
 *   <ul ref={engine.list('todo')} aria-label="To do" className="relative">
 *     <li data-sortable-item="a" data-sortable-label="Call Maja">…</li>
 *   </ul>
 *
 * The items have to be direct children of their list, and the list `relative`.
 */
import { useCallback, useLayoutEffect, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { flushSync } from 'react-dom';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { VelocityTracker } from '../../lib/gesture.ts';
import { glideFrom, prefersReducedMotion, travel } from '../../lib/motion.ts';

export type SortableOrientation = 'vertical' | 'horizontal' | 'grid';

export interface SortablePlace {
  list: string;
  /** Counted from 0, without the item that is being moved. */
  index: number;
}

export interface SortableMove {
  id: string;
  from: SortablePlace;
  to: SortablePlace;
}

export interface SortableMessage {
  name: string;
  /** Counted from 1. */
  position: number;
  count: number;
  /** The name of the list, or an empty string when there is only one. */
  list: string;
}

export interface SortableMessages {
  picked: (message: SortableMessage) => string;
  moved: (message: SortableMessage) => string;
  dropped: (message: SortableMessage) => string;
  cancelled: (message: SortableMessage) => string;
}

export interface SortableEngineOptions {
  onMove: (move: SortableMove) => void;
  orientation?: SortableOrientation;
  messages: SortableMessages;
  /** Refuse a place, such as a column that is full. */
  canDrop?: (move: SortableMove) => boolean;
}

interface Spot {
  x: number;
  y: number;
}

interface Item {
  id: string;
  element: HTMLElement;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface List {
  id: string;
  element: HTMLElement;
  items: Item[];
  gap: number;
  rtl: boolean;
  /** Where the first item starts. */
  x: number;
  y: number;
  /** The far edge, for rows that read from the right. */
  end: number;
}

interface Drag {
  mode: 'pointer' | 'keyboard';
  item: Item;
  from: SortablePlace;
  to: SortablePlace;
  lists: List[];
  clone: HTMLElement;
  slot: HTMLElement;
  /** Where the pointer holds the item, from its corner. */
  grab: Spot;
  pointer: Spot;
  velocity: [VelocityTracker, VelocityTracker];
  frame: number;
}

const ITEM = ':scope > [data-sortable-item]:not([data-ghost])';
const TRANSITION = 'translate var(--spring-move), border-radius 160ms ease';
/** How close to an edge the pointer has to be before the view scrolls. */
const EDGE = 56;

const listItems = (list: HTMLElement): HTMLElement[] => [...list.querySelectorAll<HTMLElement>(ITEM)];
const nameOf = (element: HTMLElement): string => element.dataset.sortableLabel ?? element.textContent?.trim() ?? '';

function measure(id: string, element: HTMLElement): List {
  const style = getComputedStyle(element);
  const items = listItems(element).map((node) => ({
    id: node.dataset.sortableItem ?? '',
    element: node,
    x: node.offsetLeft,
    y: node.offsetTop,
    w: node.offsetWidth,
    h: node.offsetHeight,
  }));
  const rtl = style.direction === 'rtl';
  return {
    id,
    element,
    items,
    rtl,
    gap: Number.parseFloat(style.flexDirection.startsWith('row') ? style.columnGap : style.rowGap) || 0,
    x: items.length ? Math.min(...items.map((item) => item.x)) : Number.parseFloat(style.paddingLeft) || 0,
    y: items.length ? Math.min(...items.map((item) => item.y)) : Number.parseFloat(style.paddingTop) || 0,
    end: items.length
      ? Math.max(...items.map((item) => item.x + item.w))
      : element.clientWidth - (Number.parseFloat(style.paddingRight) || 0),
  };
}

/** Where each of these would sit if they filled the list in this order. */
function arrange(list: List, order: Item[], orientation: SortableOrientation): Spot[] {
  if (orientation === 'grid') {
    return order.map((item, index) => list.items[index] ?? item);
  }
  let cursor = orientation === 'vertical' ? list.y : list.rtl ? list.end : list.x;
  return order.map((item) => {
    if (orientation === 'vertical') {
      const spot = { x: list.x, y: cursor };
      cursor += item.h + list.gap;
      return spot;
    }
    const spot = { x: list.rtl ? cursor - item.w : cursor, y: list.y };
    cursor += (item.w + list.gap) * (list.rtl ? -1 : 1);
    return spot;
  });
}

/** The corner of a list's content in the window, which offsets are counted from. */
function originOf(list: HTMLElement): Spot {
  const rect = list.getBoundingClientRect();
  return { x: rect.left + list.clientLeft - list.scrollLeft, y: rect.top + list.clientTop - list.scrollTop };
}

/** The copy that follows the hand. In the top layer no scroller or transform can clip it. */
function lift(element: HTMLElement): HTMLElement {
  const rect = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  const clone = element.cloneNode(true) as HTMLElement;
  for (const node of [clone, ...clone.querySelectorAll<HTMLElement>('*')]) {
    node.removeAttribute('id');
    node.removeAttribute('name');
    node.removeAttribute('data-sortable-item');
  }
  clone.setAttribute('data-ghost', '');
  clone.setAttribute('data-lifted', '');
  clone.setAttribute('aria-hidden', 'true');
  clone.setAttribute('popover', 'manual');
  clone.inert = true;
  Object.assign(clone.style, {
    position: 'fixed',
    inset: 'auto',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    margin: '0',
    overflow: 'hidden',
    color: style.color,
    backgroundColor: style.backgroundColor,
    borderRadius: style.borderRadius,
    boxSizing: 'border-box',
    pointerEvents: 'none',
    translate: 'none',
    opacity: '1',
    transition: 'scale var(--spring-press), border-radius var(--spring-press), box-shadow 160ms ease',
  });
  element.parentElement?.append(clone);
  clone.showPopover?.();
  // A copy starts at the top of anything that was scrolled.
  const copies = clone.querySelectorAll('*');
  element.querySelectorAll('*').forEach((node, index) => {
    if (node.scrollTop) copies[index]?.scrollTo({ top: node.scrollTop });
  });
  return clone;
}

function raise(clone: HTMLElement, up: boolean): void {
  Object.assign(clone.style, {
    scale: up && !prefersReducedMotion() ? '1.02' : '1',
    borderRadius: up ? 'calc(var(--radius) * 1.6)' : 'var(--radius)',
    boxShadow: up ? 'var(--shadow-lg)' : 'none',
  });
}

function makeSlot(item: Item): HTMLElement {
  const slot = document.createElement(item.element.tagName === 'LI' ? 'li' : 'div');
  slot.setAttribute('data-ghost', '');
  slot.setAttribute('data-slot', 'sortable-slot');
  slot.setAttribute('aria-hidden', 'true');
  slot.className =
    'pointer-events-none absolute m-0 list-none bg-muted forced-colors:outline-2 forced-colors:outline-dashed starting:opacity-0 transition-opacity';
  Object.assign(slot.style, { left: '0', top: '0', borderRadius: getComputedStyle(item.element).borderRadius });
  return slot;
}

/** Scrolls whatever is near the pointer, the list first and then what holds it. */
function autoScroll(list: HTMLElement, pointer: Spot): boolean {
  let moved = false;
  for (let node: HTMLElement | null = list; node; node = node.parentElement) {
    const root = node === document.body || node === document.documentElement;
    const target = root ? document.documentElement : node;
    const style = getComputedStyle(node);
    const scrollsY = target.scrollHeight > target.clientHeight && (root || /auto|scroll/.test(style.overflowY));
    const scrollsX = target.scrollWidth > target.clientWidth && (root || /auto|scroll/.test(style.overflowX));
    if (scrollsY || scrollsX) {
      const box = root
        ? { top: 0, left: 0, bottom: window.innerHeight, right: window.innerWidth }
        : node.getBoundingClientRect();
      const push = (at: number, start: number, end: number): number => {
        const edge = Math.min(EDGE, (end - start) / 3);
        if (at < start + edge) return -Math.ceil(Math.min(1, (start + edge - at) / edge) * 14);
        if (at > end - edge) return Math.ceil(Math.min(1, (at - end + edge) / edge) * 14);
        return 0;
      };
      const dx = scrollsX ? push(pointer.x, box.left, box.right) : 0;
      const dy = scrollsY ? push(pointer.y, box.top, box.bottom) : 0;
      if (dx || dy) {
        const before = [target.scrollLeft, target.scrollTop];
        target.scrollBy(dx, dy);
        moved ||= before[0] !== target.scrollLeft || before[1] !== target.scrollTop;
      }
    }
    if (root) break;
  }
  return moved;
}

export class SortableEngine {
  options!: SortableEngineOptions;
  private elements = new Map<string, HTMLElement>();
  private refs = new Map<string, (element: HTMLElement | null) => void | (() => void)>();
  private drag: Drag | undefined;
  private release: (() => void) | undefined;
  private landing: (() => void) | undefined;
  private committing = false;

  /** The ref for a list. The same id gives the same function. */
  list = (id: string) => {
    let ref = this.refs.get(id);
    if (!ref) {
      ref = (element) => {
        if (!element) return;
        prepareAnnouncer();
        this.elements.set(id, element);
        // Registered up front, or a browser may scroll the page under a held finger.
        const hold = (event: TouchEvent): void => {
          if (this.drag?.mode === 'pointer' && event.cancelable) event.preventDefault();
        };
        element.addEventListener('touchmove', hold, { passive: false });
        return () => {
          element.removeEventListener('touchmove', hold);
          this.elements.delete(id);
        };
      };
      this.refs.set(id, ref);
    }
    return ref;
  };

  private find(id: string): { item: HTMLElement; list: string; index: number; count: number } | undefined {
    for (const [list, element] of this.elements) {
      const items = listItems(element);
      const index = items.findIndex((item) => item.dataset.sortableItem === id);
      const item = items[index];
      if (item) return { item, list, index, count: items.length };
    }
    return undefined;
  }

  /** Where an item is now, for menus that move it without dragging. */
  where(id: string): { list: string; index: number; count: number } | undefined {
    const found = this.find(id);
    return found && { list: found.list, index: found.index, count: found.count };
  }

  /** Every list with its items, in the order they are on the page. */
  lists(): { id: string; label: string; items: string[] }[] {
    return [...this.elements]
      .sort(([, a], [, b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(([id, element]) => ({
        id,
        label: element.dataset.sortableLabel ?? element.getAttribute('aria-label') ?? '',
        items: listItems(element).map((item) => item.dataset.sortableItem ?? ''),
      }));
  }

  private say(kind: keyof SortableMessages, name: string, place: SortablePlace, own: boolean): void {
    const element = this.elements.get(place.list);
    if (!element) return;
    const others = listItems(element).length - (own ? 1 : 0);
    const message = {
      name,
      position: place.index + 1,
      count: others + 1,
      list: this.elements.size > 1 ? (element.dataset.sortableLabel ?? element.getAttribute('aria-label') ?? '') : '',
    };
    announce(this.options.messages[kind](message), kind === 'moved' ? 'assertive' : 'polite');
  }

  private start(id: string, mode: Drag['mode'], pointer: Spot): boolean {
    const found = this.find(id);
    if (!found || found.item.dataset.disabled !== undefined) return false;
    this.landing?.();
    const lists = [...this.elements]
      .sort(([, a], [, b]) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
      .map(([list, element]) => measure(list, element));
    const item = lists.find((list) => list.id === found.list)?.items[found.index];
    if (!item) return false;
    const rect = item.element.getBoundingClientRect();
    const from = { list: found.list, index: found.index };
    const clone = lift(item.element);
    const slot = makeSlot(item);
    const drag: Drag = {
      mode,
      item,
      from,
      to: from,
      lists,
      clone,
      slot,
      pointer,
      grab: { x: pointer.x - rect.left, y: pointer.y - rect.top },
      velocity: [new VelocityTracker(), new VelocityTracker()],
      frame: 0,
    };
    this.drag = drag;
    item.element.style.opacity = '0';
    item.element.setAttribute('data-dragging', '');
    for (const list of lists) {
      list.element.setAttribute('data-sorting', mode);
      // Under the keyboard things are simply there.
      if (mode === 'pointer' && !prefersReducedMotion()) for (const other of list.items) other.element.style.transition = TRANSITION;
    }
    this.apply();
    // A frame at rest first, so that lifting is seen.
    void clone.offsetWidth;
    raise(clone, true);
    if (mode === 'keyboard') {
      clone.style.outline = '2px solid var(--ring)';
      clone.style.outlineOffset = '2px';
      this.follow();
    } else {
      const tick = (): void => {
        if (this.drag !== drag) return;
        const target = drag.lists.find((list) => list.id === drag.to.list);
        if (target && autoScroll(target.element, drag.pointer)) this.aim();
        drag.frame = requestAnimationFrame(tick);
      };
      drag.frame = requestAnimationFrame(tick);
    }
    this.say('picked', nameOf(item.element), from, true);
    return true;
  }

  /** Moves everything to where it would be if the item were let go now. */
  private apply(): void {
    const drag = this.drag;
    if (!drag) return;
    const { orientation = 'vertical' } = this.options;
    for (const list of drag.lists) {
      const order = list.items.filter((item) => item !== drag.item);
      const target = list.id === drag.to.list;
      if (target) order.splice(drag.to.index, 0, drag.item);
      const spots = arrange(list, order, orientation);
      order.forEach((item, index) => {
        const spot = spots[index] ?? item;
        item.element.toggleAttribute('data-first', index === 0);
        item.element.toggleAttribute('data-last', index === order.length - 1);
        if (item !== drag.item) {
          const own = item === list.items[index] && list.items.length === order.length;
          item.element.style.translate = own ? '' : `${spot.x - item.x}px ${spot.y - item.y}px`;
          return;
        }
        const width = orientation === 'vertical' ? (list.items[0]?.w ?? list.end - list.x) : item.w;
        const fresh = drag.slot.parentElement !== list.element;
        Object.assign(drag.slot.style, {
          width: `${width}px`,
          height: `${item.h}px`,
          transition: fresh || drag.mode === 'keyboard' || prefersReducedMotion() ? 'opacity 120ms' : `${TRANSITION}, opacity 120ms`,
          translate: `${spot.x}px ${spot.y}px`,
        });
        if (fresh) list.element.append(drag.slot);
      });
      // A list that takes one more grows to hold it.
      list.element.style.minHeight =
        target && drag.from.list !== list.id && orientation === 'vertical'
          ? `${list.element.offsetHeight + (list.element.style.minHeight ? 0 : drag.item.h + list.gap)}px`
          : '';
    }
  }

  /** Picks the place whose middle is nearest to the middle of the held item. */
  private aim(): void {
    const drag = this.drag;
    if (!drag) return;
    const { orientation = 'vertical', canDrop } = this.options;
    const middle = {
      x: drag.pointer.x - drag.grab.x + drag.item.w / 2,
      y: drag.pointer.y - drag.grab.y + drag.item.h / 2,
    };
    // The list under the middle of the item, or the closest one.
    const distance = (list: List): number => {
      const rect = list.element.getBoundingClientRect();
      const dx = Math.max(rect.left - middle.x, 0, middle.x - rect.right);
      const dy = Math.max(rect.top - middle.y, 0, middle.y - rect.bottom);
      return dx * 4 + dy;
    };
    const list = drag.lists.reduce((best, next) => (distance(next) < distance(best) ? next : best));
    const origin = originOf(list.element);
    const others = list.items.filter((item) => item !== drag.item);
    const spots = arrange(list, others, orientation);
    const last = others.at(-1);
    const end = spots.at(-1);
    let cursor: Spot = { x: list.x, y: list.y };
    if (orientation === 'vertical' && last && end) cursor = { x: end.x, y: end.y + last.h + list.gap };
    if (orientation === 'horizontal') {
      if (list.rtl) cursor = { x: (end?.x ?? list.end) - (end ? list.gap : 0) - drag.item.w, y: list.y };
      else if (last && end) cursor = { x: end.x + last.w + list.gap, y: list.y };
    }
    if (orientation === 'grid') cursor = list.items[others.length] ?? cursor;

    let index = 0;
    let closest = Infinity;
    for (let at = 0; at <= others.length; at += 1) {
      const spot = spots[at] ?? cursor;
      // In a row that reads from the right, a wider item starts further along.
      const x = orientation === 'horizontal' && list.rtl && at < others.length ? spot.x + (others[at]?.w ?? 0) - drag.item.w : spot.x;
      const away = Math.hypot(origin.x + x + drag.item.w / 2 - middle.x, origin.y + spot.y + drag.item.h / 2 - middle.y);
      if (away < closest) {
        closest = away;
        index = at;
      }
    }
    const to = { list: list.id, index };
    if (to.list === drag.to.list && to.index === drag.to.index) return;
    if (canDrop && !canDrop({ id: drag.item.id, from: drag.from, to })) return;
    drag.to = to;
    this.apply();
    this.say('moved', nameOf(drag.item.element), to, to.list === drag.from.list);
  }

  /** Under the keyboard the held item is simply at its place. */
  private follow(): void {
    const drag = this.drag;
    if (!drag) return;
    const spot = (): DOMRect | undefined => drag.slot.getBoundingClientRect();
    const transition = drag.slot.style.transition;
    drag.slot.style.transition = 'none';
    drag.slot.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    const rect = spot();
    if (rect) Object.assign(drag.clone.style, { left: `${rect.left}px`, top: `${rect.top}px` });
    drag.slot.style.transition = transition;
  }

  private drop(commit: boolean): void {
    const drag = this.drag;
    if (!drag) return;
    this.drag = undefined;
    this.release?.();
    cancelAnimationFrame(drag.frame);
    const { from, to, clone, slot, item } = drag;
    const name = nameOf(item.element);
    const moved = commit && (from.list !== to.list || from.index !== to.index);
    const focused = drag.mode === 'keyboard' ? document.activeElement : null;
    const handle = focused && item.element.contains(focused) ? focused.getAttribute('data-slot') : null;
    const speed: [number, number] = [drag.velocity[0].read(), drag.velocity[1].read()];

    // Everything goes back to its own place in the same frame as the new order arrives.
    for (const list of drag.lists) {
      list.element.removeAttribute('data-sorting');
      list.element.style.minHeight = '';
      for (const other of list.items) {
        other.element.style.transition = 'none';
        other.element.style.translate = '';
      }
    }
    slot.remove();
    item.element.removeAttribute('data-dragging');
    if (moved) {
      this.committing = true;
      flushSync(() => this.options.onMove({ id: item.id, from, to }));
      this.committing = false;
    }
    for (const list of drag.lists) {
      for (const other of list.items) {
        other.element.removeAttribute('data-first');
        other.element.removeAttribute('data-last');
      }
    }

    this.say(commit ? 'dropped' : 'cancelled', name, commit ? to : from, true);
    const landed = this.find(item.id)?.item;
    item.element.style.opacity = '';
    if (handle && landed) {
      const again = landed.matches(`[data-slot="${handle}"]`)
        ? landed
        : landed.querySelector<HTMLElement>(`[data-slot="${handle}"]`);
      again?.focus({ preventScroll: true });
    }
    this.land(clone, landed, drag.mode === 'pointer' ? speed : [0, 0]);
    requestAnimationFrame(() => {
      for (const list of drag.lists) for (const other of list.items) other.element.style.transition = '';
    });
  }

  /** Flies the copy from where the hand left it to where the item now is. */
  private land(clone: HTMLElement, target: HTMLElement | undefined, speed: [number, number]): void {
    this.landing?.();
    if (!target) {
      clone.remove();
      return;
    }
    const now = clone.getBoundingClientRect();
    const rect = target.getBoundingClientRect();
    // The middle does not move when the copy shrinks back to its own size.
    const dx = now.left + now.width / 2 - (rect.left + rect.width / 2);
    const dy = now.top + now.height / 2 - (rect.top + rect.height / 2);
    Object.assign(clone.style, {
      left: `${rect.left}px`,
      top: `${rect.top}px`,
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      outline: 'none',
    });
    // It stays above the others while it is over them, and settles as it arrives.
    void clone.offsetWidth;
    clone.style.transition = 'scale var(--spring-press), border-radius 160ms ease 160ms, box-shadow 180ms ease 200ms';
    raise(clone, false);
    const flight = travel(clone, 'translate', [dx, dy], { spring: 'move', velocity: speed });
    const finish = (): void => {
      if (this.landing !== finish) return;
      this.landing = undefined;
      clone.remove();
      target.style.opacity = '';
    };
    this.landing = finish;
    if (!flight) return finish();
    target.style.opacity = '0';
    flight.finished.then(finish, finish);
  }

  /** Moves an item without a drag, and lets everything travel to its new place. */
  move(id: string, to: SortablePlace): void {
    const found = this.find(id);
    if (!found) return;
    const from = { list: found.list, index: found.index };
    if (from.list === to.list && from.index === to.index) return;
    if (this.options.canDrop && !this.options.canDrop({ id, from, to })) return;
    this.landing?.();
    const before = new Map<string, DOMRect>();
    for (const element of this.elements.values()) {
      for (const item of listItems(element)) before.set(item.dataset.sortableItem ?? '', item.getBoundingClientRect());
    }
    const name = nameOf(found.item);
    const clone = lift(found.item);
    clone.style.transition = 'none';
    raise(clone, true);
    this.committing = true;
    flushSync(() => this.options.onMove({ id, from, to }));
    this.committing = false;
    for (const element of this.elements.values()) {
      for (const item of listItems(element)) {
        const old = before.get(item.dataset.sortableItem ?? '');
        if (!old || item.dataset.sortableItem === id) continue;
        const rect = item.getBoundingClientRect();
        glideFrom(item, { x: old.left - rect.left, y: old.top - rect.top });
      }
    }
    const landed = this.find(id)?.item;
    this.land(clone, landed, [0, 0]);
    this.say('dropped', name, to, true);
  }

  pointerDown(event: PointerEvent, id: string, { fromHandle }: { fromHandle: boolean }): void {
    if (event.button !== 0 || this.drag || this.release) return;
    const found = this.find(id);
    if (!found || found.item.dataset.disabled !== undefined) return;
    // A finger that rests picks the item up; one that moves is scrolling.
    const hold = event.pointerType === 'touch' && !fromHandle;
    const origin = { x: event.clientX, y: event.clientY };
    let started = false;
    const begin = (): void => {
      started = this.start(id, 'pointer', origin);
      if (!started) this.release?.();
    };
    const timer = hold ? window.setTimeout(begin, 250) : undefined;

    const onMove = (next: PointerEvent): void => {
      if (next.pointerId !== event.pointerId) return;
      const far = Math.hypot(next.clientX - origin.x, next.clientY - origin.y);
      if (!started) {
        if (hold) {
          if (far > 8) this.release?.();
          return;
        }
        if (far < 4) return;
        begin();
      }
      const drag = this.drag;
      if (!drag) return;
      drag.pointer = { x: next.clientX, y: next.clientY };
      drag.velocity[0].add(next.clientX);
      drag.velocity[1].add(next.clientY);
      drag.clone.style.translate = `${next.clientX - origin.x}px ${next.clientY - origin.y}px`;
      this.aim();
    };
    const onUp = (next: PointerEvent): void => {
      if (next.pointerId !== event.pointerId) return;
      if (!started) return this.release?.();
      // The click that follows a drag must not reach what is under it.
      const swallow = (click: Event): void => {
        click.stopPropagation();
        click.preventDefault();
      };
      window.addEventListener('click', swallow, { capture: true, once: true });
      setTimeout(() => window.removeEventListener('click', swallow, { capture: true }), 0);
      this.drop(next.type === 'pointerup');
    };
    const onKey = (key: KeyboardEvent): void => {
      if (key.key !== 'Escape' || !started) return;
      key.preventDefault();
      key.stopPropagation();
      this.drop(false);
    };
    const onMenu = (menu: Event): void => menu.preventDefault();
    this.release = () => {
      this.release = undefined;
      clearTimeout(timer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('keydown', onKey, true);
      window.removeEventListener('contextmenu', onMenu, true);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('keydown', onKey, true);
    if (hold) window.addEventListener('contextmenu', onMenu, true);
  }

  keyDown(event: ReactKeyboardEvent, id: string): void {
    const drag = this.drag;
    const press = event.key === ' ' || event.key === 'Enter'; // lint-ok: ime - a button, not a text field
    if (!drag) {
      if (!press || event.repeat) return;
      event.preventDefault();
      this.start(id, 'keyboard', { x: 0, y: 0 });
      return;
    }
    if (drag.mode !== 'keyboard' || drag.item.id !== id) return;
    if (event.key === 'Tab') return this.drop(false);
    if (press || event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) this.drop(press);
      return;
    }

    const { orientation = 'vertical', canDrop } = this.options;
    const at = drag.lists.findIndex((list) => list.id === drag.to.list);
    const list = drag.lists[at];
    if (!list) return;
    const last = list.items.length - (drag.from.list === list.id ? 1 : 0);
    const forward = list.rtl ? 'ArrowLeft' : 'ArrowRight';
    const back = list.rtl ? 'ArrowRight' : 'ArrowLeft';
    const columns = orientation === 'grid' ? list.items.filter((item) => item.y === list.y).length : 1;
    const steps: Record<string, number> = {
      vertical: { ArrowUp: -1, ArrowDown: 1 },
      horizontal: { [back]: -1, [forward]: 1 },
      grid: { [back]: -1, [forward]: 1, ArrowUp: -columns, ArrowDown: columns },
    }[orientation] as Record<string, number>;
    let to: SortablePlace | undefined;
    if (event.key in steps) to = { list: list.id, index: Math.max(0, Math.min(last, drag.to.index + (steps[event.key] ?? 0))) };
    else if (event.key === 'Home') to = { list: list.id, index: 0 };
    else if (event.key === 'End') to = { list: list.id, index: last };
    else if (orientation === 'vertical' && drag.lists.length > 1 && (event.key === forward || event.key === back)) {
      // On to the next list that will take it.
      const step = event.key === forward ? 1 : -1;
      for (let next = at + step; drag.lists[next] && !to; next += step) {
        const other = drag.lists[next] as List;
        const length = other.items.length - (drag.from.list === other.id ? 1 : 0);
        const place = { list: other.id, index: Math.min(drag.to.index, length) };
        if (!canDrop || canDrop({ id, from: drag.from, to: place })) to = place;
      }
    } else return;
    event.preventDefault();
    if (!to || (to.list === drag.to.list && to.index === drag.to.index)) return;
    if (canDrop && !canDrop({ id, from: drag.from, to })) return;
    drag.to = to;
    this.apply();
    this.follow();
    this.say('moved', nameOf(drag.item.element), to, to.list === drag.from.list);
  }

  /** Focus that leaves takes nothing with it. */
  blur(id: string): void {
    if (!this.committing && this.drag?.mode === 'keyboard' && this.drag.item.id === id) this.drop(false);
  }

  destroy(): void {
    this.drop(false);
    this.release?.();
    this.landing?.();
  }
}

/** One engine for as long as the component lives. */
export function useSortableEngine(options: SortableEngineOptions): SortableEngine {
  const [engine] = useState(() => new SortableEngine());
  const sync = useCallback(
    (next: SortableEngineOptions) => {
      engine.options = next;
    },
    [engine],
  );
  useLayoutEffect(() => sync(options));
  useLayoutEffect(() => () => engine.destroy(), [engine]);
  return engine;
}
