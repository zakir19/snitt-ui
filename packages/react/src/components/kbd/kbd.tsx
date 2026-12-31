'use client';

import type { ComponentProps } from 'react';
import { useHydrated } from '../../hooks/use-hydrated.ts';
import { isApplePlatform } from '../../lib/keys.ts';
import { cn } from '../../lib/utils.ts';
import { useLabels } from '../locale-provider/locale-provider.tsx';

const APPLE_KEYS: Record<string, string> = {
  mod: '⌘',
  meta: '⌘',
  ctrl: '⌃',
  alt: '⌥',
  shift: '⇧',
  enter: '↵',
  backspace: '⌫',
  escape: 'esc',
};

const OTHER_KEYS: Record<string, string> = {
  mod: 'Ctrl',
  meta: 'Win',
  ctrl: 'Ctrl',
  alt: 'Alt',
  shift: 'Shift',
  enter: 'Enter',
  backspace: 'Backspace',
  escape: 'Esc',
};

const SHARED_KEYS: Record<string, string> = {
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
  space: 'Space',
  tab: 'Tab',
};

const defaultLabels = {
  command: 'Command',
  control: 'Control',
  option: 'Option',
  shift: 'Shift',
  enter: 'Return',
  backspace: 'Delete',
  up: 'Up arrow',
  down: 'Down arrow',
  left: 'Left arrow',
  right: 'Right arrow',
};

/** Screen readers read these signs unevenly or not at all, so each has a name. */
const SIGN_NAMES: Record<string, keyof typeof defaultLabels> = {
  '⌘': 'command',
  '⌃': 'control',
  '⌥': 'option',
  '⇧': 'shift',
  '↵': 'enter',
  '⌫': 'backspace',
  '↑': 'up',
  '↓': 'down',
  '←': 'left',
  '→': 'right',
};

const spell = (key: string): string => (/^(?:.|f\d+)$/i.test(key) ? key.toUpperCase() : key.charAt(0).toUpperCase() + key.slice(1));

/** A `+` at the very end is the plus key itself, as in `mod++`. */
const split = (combo: string): string[] => combo.split(/\+(?!$)/);

/** Turns `mod+shift+k` into the key names people see on their own keyboard. */
function formatKeys(combo: string, apple: boolean): string[] {
  const names = apple ? APPLE_KEYS : OTHER_KEYS;
  return split(combo).map((key) => {
    const name = key.toLowerCase();
    return names[name] ?? SHARED_KEYS[name] ?? spell(key);
  });
}

/** The same shortcut in the form `aria-keyshortcuts` expects. */
function toAriaKeys(combo: string, apple: boolean): string {
  const names: Record<string, string> = {
    mod: apple ? 'Meta' : 'Control',
    meta: 'Meta',
    ctrl: 'Control',
    alt: 'Alt',
    shift: 'Shift',
    // The `+` joins the keys, so the key of that name is written out.
    '+': 'Plus',
    arrowup: 'ArrowUp',
    arrowdown: 'ArrowDown',
    arrowleft: 'ArrowLeft',
    arrowright: 'ArrowRight',
    pageup: 'PageUp',
    pagedown: 'PageDown',
  };
  return split(combo)
    .map((key) => names[key.toLowerCase()] ?? spell(key))
    .join('+');
}

/** Whether to show Apple key names. False until hydrated, so markup matches the server. */
function useAppleKeys(): boolean {
  return useHydrated() && isApplePlatform();
}

export interface KbdProps extends ComponentProps<'kbd'> {
  /**
   * The shortcut, joined with `+`. `mod` is Command on Apple and Control
   * elsewhere. Leave it out to write the keys yourself as children.
   */
  keys?: string;
}

/** Shows which keys to press, with the names on the reader's own keyboard. */
function Kbd({ keys, className, children, ...props }: KbdProps) {
  const apple = useAppleKeys();
  const labels = useLabels('kbd', defaultLabels);
  const parts = keys ? formatKeys(keys, apple) : [children];
  return (
    <kbd
      data-slot="kbd"
      // A shortcut is read in the same order in every language: Control, then K.
      dir="ltr"
      className={cn('inline-flex w-fit items-center font-sans text-xs font-medium text-muted-foreground sn-cut-x', className)}
      {...props}
    >
      {parts.map((part, index) => (
        <kbd
          // The keys of one shortcut never change order.
          key={index}
          className="inline-grid h-5 min-w-5 place-items-center font-sans rounded-sm border border-transparent bg-block px-1.5 text-secondary-foreground"
        >
          {typeof part === 'string' && SIGN_NAMES[part] ? (
            <>
              <span aria-hidden="true">{part}</span>
              <span className="sr-only">{labels[SIGN_NAMES[part]]}</span>
            </>
          ) : (
            part
          )}
        </kbd>
      ))}
    </kbd>
  );
}

export { formatKeys, Kbd, toAriaKeys, useAppleKeys };
