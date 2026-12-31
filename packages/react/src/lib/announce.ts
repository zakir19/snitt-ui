/**
 * Speaks a short message through the screen reader without moving focus.
 *
 * Browsers with `ariaNotify` get the native call. The rest get one pair of live
 * regions that stay on the page: a region added together with its text is
 * usually not read at all, so `prepareAnnouncer` has to run before the first
 * message.
 */
export type AnnouncePriority = 'polite' | 'assertive';

type NotifyingDocument = Document & {
  ariaNotify?: (message: string, options?: { priority?: 'normal' | 'high' }) => void;
};

const REGION_ATTRIBUTE = 'data-snitt-announcer';
const HIDDEN_STYLE =
  'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0';

function getRegion(priority: AnnouncePriority): HTMLElement {
  const existing = document.querySelector<HTMLElement>(`[${REGION_ATTRIBUTE}="${priority}"]`);
  if (existing) return existing;

  const region = document.createElement('div');
  region.setAttribute(REGION_ATTRIBUTE, priority);
  region.setAttribute('aria-live', priority);
  region.setAttribute('aria-atomic', 'true');
  region.setAttribute('role', priority === 'assertive' ? 'alert' : 'status');
  region.style.cssText = HIDDEN_STYLE;
  document.body.append(region);
  return region;
}

/** Puts the live regions on the page. Safe to call more than once. */
export function prepareAnnouncer(): void {
  if (typeof document === 'undefined') return;
  getRegion('polite');
  getRegion('assertive');
}

export function announce(message: string, priority: AnnouncePriority = 'polite'): void {
  if (typeof document === 'undefined' || !message) return;

  const notifier = document as NotifyingDocument;
  if (typeof notifier.ariaNotify === 'function') {
    notifier.ariaNotify(message, { priority: priority === 'assertive' ? 'high' : 'normal' });
  }

  // The region is written either way: it is what tests and older readers see,
  // and `ariaNotify` output is not repeated from it while the text is unchanged.
  const region = getRegion(priority);
  if (typeof notifier.ariaNotify === 'function') {
    region.setAttribute('aria-live', 'off');
    region.removeAttribute('role');
  }
  // Repeating the same text is not a change, so nothing would be read.
  region.textContent = region.textContent === message ? `${message}\u00A0` : message;
}
