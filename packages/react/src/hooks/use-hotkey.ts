'use client';

import { useEffect, useEffectEvent } from 'react';
import { isApplePlatform, isComposing, isEditable } from '../lib/keys.ts';

export interface HotkeyOptions {
  /** @default true */
  enabled?: boolean;
  /**
   * Also run while typing in a field. Shortcuts with a modifier always do.
   * @default false
   */
  allowInInputs?: boolean;
  /** @default true */
  preventDefault?: boolean;
}

function matches(event: KeyboardEvent, combo: string): boolean {
  const parts = combo.toLowerCase().split(/\+(?!$)/); // the plus key itself stays: 'mod++'
  const key = parts.pop() ?? '';
  const apple = isApplePlatform();
  const wants = {
    meta: parts.includes('meta') || (apple && parts.includes('mod')),
    ctrl: parts.includes('ctrl') || (!apple && parts.includes('mod')),
    alt: parts.includes('alt'),
    shift: parts.includes('shift'),
  };
  if (event.metaKey !== wants.meta || event.ctrlKey !== wants.ctrl || event.altKey !== wants.alt) return false;
  // Shift is part of how symbols like ? are typed, so it only counts for letters and named keys.
  if (event.shiftKey !== wants.shift && (wants.shift || /^[a-z]$|^.{2,}$/.test(key))) return false;

  if (event.key.toLowerCase() === (key === 'space' ? ' ' : key)) return true;
  // On a Greek or Cyrillic layout the K key does not type "k", but it is still the K key.
  return /^[a-z]$/.test(key) && !/^[a-z]$/i.test(event.key) && event.code === `Key${key.toUpperCase()}`;
}

/**
 * Runs a handler for a keyboard shortcut anywhere on the page.
 *
 *   useHotkey('mod+k', openSearch)   Command K on Apple, Control K elsewhere
 */
export function useHotkey(combo: string, handler: (event: KeyboardEvent) => void, options: HotkeyOptions = {}): void {
  const { enabled = true, allowInInputs = false, preventDefault = true } = options;

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.defaultPrevented || isComposing(event) || !matches(event, combo)) return;
    const hasModifier = event.metaKey || event.ctrlKey || event.altKey;
    if (isEditable(event.target) && !hasModifier && !allowInInputs) return;
    if (preventDefault) event.preventDefault();
    handler(event);
  });

  useEffect(() => {
    if (!enabled) return;
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [enabled]);
}
