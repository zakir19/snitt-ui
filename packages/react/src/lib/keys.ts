import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

/**
 * True while someone is composing text with an input method editor, where Enter
 * confirms a word and Escape cancels one. Check it before acting on either key.
 *
 * `isComposing` alone is not enough: Safari ends the composition before it
 * sends the Enter that confirmed it, and marks that key with code 229 instead.
 */
export function isComposing(event: KeyboardEvent | ReactKeyboardEvent): boolean {
  const native = 'nativeEvent' in event ? event.nativeEvent : event;
  return native.isComposing || native.keyCode === 229;
}

/** Whether shortcuts should be written with Command rather than Control. */
export function isApplePlatform(): boolean {
  if (typeof navigator === 'undefined') return false;
  const { platform = '', userAgent } = navigator;
  return /mac|iphone|ipad|ipod/i.test(platform || userAgent);
}

/** True when typing in the element should not trigger single-key shortcuts. */
export function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable || target.matches('textarea, select')) return true;
  return target.matches(
    'input:not([type=button], [type=checkbox], [type=radio], [type=range], [type=submit], [type=reset], [type=file], [type=color])',
  );
}
