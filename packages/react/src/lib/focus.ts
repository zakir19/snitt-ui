const FOCUSABLE = 'a[href], button, input, select, textarea, summary, [tabindex]';

/**
 * Moves focus to the next thing on the page before `box` goes away, so it never
 * falls to the top. It does nothing when focus is somewhere else.
 */
export function leaveFocus(box: HTMLElement | null): void {
  if (!box || !box.contains(document.activeElement)) return;
  const outside = [...document.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (node) => !box.contains(node) && node.tabIndex >= 0 && !node.matches(':disabled') && node.getClientRects().length > 0,
  );
  const after = outside.filter((node) => box.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING);
  const before = outside.filter((node) => !after.includes(node)).reverse();
  // A pointer user has not asked to be taken anywhere, so the page only scrolls for the keyboard.
  const preventScroll = !box.querySelector(':focus-visible');
  // Some cannot take it, such as one that is inert or invisible: try until one does.
  for (const node of [...after, ...before]) {
    node.focus({ preventScroll });
    if (document.activeElement === node) return;
  }
}
