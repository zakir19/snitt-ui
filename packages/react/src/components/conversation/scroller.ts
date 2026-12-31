/**
 * Keeps a chat where the reader wants it. No React in here and no state per
 * scroll frame: it moves the scroll position itself and only reports when
 * "at the end" or the unread count changes.
 *
 * - It follows new text only while the reader is at the end. The wheel, a
 *   finger, the keys, the scroll bar and selecting text all let go at once.
 * - A new question is put near the top, by making room under it. The reply
 *   fills the room, and then the end is followed again.
 * - Whatever is added above stays out of sight: the row being read holds still.
 */
import { glideFrom } from '../../lib/motion.ts';
import type { ConversationStore } from './context.ts';

/** This close to the end counts as being there. */
const NEAR = 24;
/** Further than this and the jump button shows. */
const FAR = 64;
/** How much of the message before stays visible above a new question. */
const PEEK = 56;

export interface ScrollerOptions {
  viewport: HTMLElement;
  content: HTMLElement;
  spacer: HTMLElement;
  store: ConversationStore;
  anchor: 'question' | 'end';
  onReachStart: () => void;
}

/** Distance from the top of the content, ignoring running transforms. */
function topWithin(element: HTMLElement, content: HTMLElement): number {
  let top = 0;
  let node: HTMLElement | null = element;
  while (node && node !== content) {
    top += node.offsetTop;
    node = node.offsetParent instanceof HTMLElement ? node.offsetParent : null;
  }
  return top;
}

export function createScroller({ viewport, content, spacer, store, anchor, onReachStart }: ScrollerOptions): () => void {
  let pinned = true;
  let touching = false;
  let dragging = false;
  let selecting = false;
  let unread = 0;
  let lastTop = 0;
  let question: HTMLElement | undefined;
  let reading: { row: HTMLElement; top: number } | undefined;
  let last: Element | undefined;
  let held: Element | undefined;

  const gap = (): number => viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop;
  const follows = (): boolean => pinned && !touching && !dragging && !selecting;

  const report = (): void => {
    if (pinned) unread = 0;
    store.set({ atEnd: pinned || gap() <= FAR, unread });
  };

  /** Notes which row is at the top of the view, to hold it there. */
  const remember = (): void => {
    const rows = content.children;
    const edge = viewport.scrollTop - content.offsetTop;
    let low = 0;
    let high = rows.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      const row = rows[middle] as HTMLElement;
      if (row.offsetTop + row.offsetHeight > edge) high = middle;
      else low = middle + 1;
    }
    // Held still is the first message that starts in view. Not a spinner or a
    // date above it, which stays put while older messages arrive under it, and
    // not one cut off by the top edge, whose height may still be an estimate.
    let row: HTMLElement | undefined;
    for (let at = low; at < rows.length && !row; at++) {
      const next = rows[at] as HTMLElement;
      if (next.offsetTop >= edge + viewport.clientHeight) break;
      if (next.offsetTop >= edge && (next.matches('[data-slot=message]') || next.querySelector('[data-slot=message]'))) row = next;
    }
    row ??= rows[low] as HTMLElement | undefined;
    reading = row ? { row, top: row.offsetTop } : undefined;
  };

  const update = (): void => {
    let room = 0;
    if (question?.isConnected) {
      const used = content.offsetHeight - topWithin(question, content);
      const padding = Number.parseFloat(getComputedStyle(viewport).paddingBottom) || 0;
      room = Math.max(0, viewport.clientHeight - used - PEEK - padding);
    }
    const height = `${room}px`;
    if (spacer.style.height !== height) spacer.style.height = height;

    if (follows()) {
      viewport.scrollTop = viewport.scrollHeight;
    } else if (reading?.row.isConnected) {
      const moved = reading.row.offsetTop - reading.top;
      if (Math.abs(moved) >= 1) viewport.scrollTop += moved;
    }
    lastTop = viewport.scrollTop;
    remember();
    report();
  };

  const release = (): void => {
    if (viewport.scrollHeight <= viewport.clientHeight) return;
    pinned = false;
    remember();
    // Stops a smooth scroll that is still on its way down.
    viewport.scrollTo({ top: viewport.scrollTop, behavior: 'instant' });
    report();
  };

  const settle = (): void => {
    if (gap() <= NEAR) pinned = true;
    update();
  };

  const onScroll = (): void => {
    const top = viewport.scrollTop;
    const left = gap();
    if (top < lastTop - 0.5 && left > 1) pinned = false;
    else if (top > lastTop && left <= NEAR) pinned = true;
    if (top < 120 && lastTop >= 120) onReachStart();
    lastTop = top;
    remember();
    report();
  };

  const onWheel = (event: WheelEvent): void => {
    if (event.deltaY < 0) release();
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    // In a field the arrows move the caret, not the thread.
    if ((event.target as Element).closest('input, textarea, select, [contenteditable]:not([contenteditable=false])')) return;
    if (event.key === 'ArrowUp' || event.key === 'PageUp' || event.key === 'Home' || (event.key === ' ' && event.shiftKey)) {
      release();
    }
  };
  const onTouchStart = (): void => {
    touching = true;
  };
  const onTouchEnd = (): void => {
    touching = false;
    settle();
  };
  const onPointerDown = (event: PointerEvent): void => {
    if (event.target !== viewport || event.pointerType === 'touch') return;
    const bar = viewport.offsetWidth - viewport.clientWidth;
    const onBar = getComputedStyle(viewport).direction === 'rtl' ? event.offsetX < bar : event.offsetX >= viewport.clientWidth;
    if (!onBar) return;
    dragging = true;
    release();
  };
  const onPointerUp = (): void => {
    if (!dragging) return;
    dragging = false;
    settle();
  };
  const onSelection = (): void => {
    const selection = document.getSelection();
    const holding = Boolean(selection && !selection.isCollapsed && content.contains(selection.anchorNode));
    if (holding === selecting) return;
    selecting = holding;
    if (holding) release();
    else settle();
  };

  const onFocusIn = (event: FocusEvent): void => {
    held = event.target as Element;
  };
  const onFocusOut = (): void => {
    // Removing an element blurs it too. Only forget one that is still there.
    queueMicrotask(() => {
      if (held?.isConnected && !held.contains(document.activeElement)) held = undefined;
    });
  };

  const messages = (): NodeListOf<Element> => content.querySelectorAll('[data-slot=message]');
  const lastRow = (): Element | undefined => {
    const all = messages();
    return all[all.length - 1] ?? content.lastElementChild ?? undefined;
  };

  const changes = new MutationObserver((records) => {
    const added: HTMLElement[] = [];
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof HTMLElement) || node.hasAttribute('data-ghost')) continue;
        if (node.matches('[data-slot=message]')) added.push(node);
        else {
          const inside = node.querySelectorAll<HTMLElement>('[data-slot=message]');
          if (inside.length) added.push(...inside);
          else if (record.target === content) added.push(node);
        }
      }
    }

    // A suggestion that was chosen, or a button whose message went: focus stays here.
    if (held && !held.isConnected) {
      held = undefined;
      if (document.activeElement === document.body) viewport.focus({ preventScroll: true });
    }

    let previous = last;
    last = lastRow();
    // The newest message can be swapped for another: a new id, or a second try.
    let replaced = 0;
    if (previous && !previous.isConnected) {
      const fresh = new Set<Element>(added);
      previous = [...messages()].findLast((node) => !fresh.has(node));
      replaced = 1;
    }
    if (!previous) {
      // A first message, or a whole other thread: start at its end.
      question = anchor === 'question' && added.length === 1 && added[0]?.dataset.role === 'user' ? added[0] : undefined;
      pinned = true;
      unread = 0;
      update();
      return;
    }

    const kept = previous;
    const newer = added.filter((node) => kept.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
    const asked = newer.findLast((node) => node.dataset.role === 'user');
    if (asked) {
      // Sending is a wish to see it, wherever the reader was.
      const before = viewport.scrollTop;
      question = anchor === 'question' ? asked : undefined;
      pinned = true;
      selecting = false;
      update();
      const moved = viewport.scrollTop - before;
      if (moved > 0 && moved < viewport.clientHeight * 1.5) glideFrom(content, { y: moved }, { spring: 'settle' });
      return;
    }
    if (!pinned) unread += Math.max(0, newer.length - replaced);
    update();
  });

  // Runs after layout and before paint, so growth is never seen as a jump.
  const sizes = new ResizeObserver(update);

  store.scrollToEnd = (behavior = 'smooth') => {
    pinned = true;
    unread = 0;
    viewport.scrollTo({ top: viewport.scrollHeight, behavior });
    report();
  };
  store.focus = () => viewport.focus({ preventScroll: true });

  last = lastRow();
  update();
  changes.observe(content, { childList: true, subtree: true });
  sizes.observe(content);
  sizes.observe(viewport);
  viewport.addEventListener('scroll', onScroll, { passive: true });
  viewport.addEventListener('wheel', onWheel, { passive: true });
  viewport.addEventListener('keydown', onKeyDown);
  content.addEventListener('focusin', onFocusIn);
  content.addEventListener('focusout', onFocusOut);
  viewport.addEventListener('touchstart', onTouchStart, { passive: true });
  viewport.addEventListener('touchend', onTouchEnd);
  viewport.addEventListener('touchcancel', onTouchEnd);
  viewport.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  document.addEventListener('selectionchange', onSelection);

  return () => {
    changes.disconnect();
    sizes.disconnect();
    viewport.removeEventListener('scroll', onScroll);
    viewport.removeEventListener('wheel', onWheel);
    viewport.removeEventListener('keydown', onKeyDown);
    content.removeEventListener('focusin', onFocusIn);
    content.removeEventListener('focusout', onFocusOut);
    viewport.removeEventListener('touchstart', onTouchStart);
    viewport.removeEventListener('touchend', onTouchEnd);
    viewport.removeEventListener('touchcancel', onTouchEnd);
    viewport.removeEventListener('pointerdown', onPointerDown);
    window.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('selectionchange', onSelection);
  };
}
