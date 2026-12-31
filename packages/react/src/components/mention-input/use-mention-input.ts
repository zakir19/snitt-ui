'use client';

import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CompositionEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { useControllableState } from '../../hooks/use-controllable-state.ts';
import { announce, prepareAnnouncer } from '../../lib/announce.ts';
import { isComposing } from '../../lib/keys.ts';
import { defineLabels, fillLabel } from '../../lib/labels.ts';
import { motion, prefersReducedMotion } from '../../lib/motion.ts';
import { useLabels, useLocale } from '../locale-provider/locale-provider.tsx';
import {
  applyEdit,
  parseMentions,
  replaceRange,
  serializeMentions,
  type Mention,
  type MentionText,
} from './mention-text.ts';

export const mentionLabels = defineLabels({
  suggestions: 'Suggestions',
  results: { one: '{count} result', other: '{count} results' },
  none: 'No matches',
  loading: 'Searching…',
  failed: 'The list could not be loaded. Keep typing to try again.',
  added: '{name} added',
});

export type MentionLabels = typeof mentionLabels;

export interface MentionItem {
  /** What the value keeps. */
  id: string;
  /** What the list and the box show. */
  label: string;
  /** A short second line, such as a role or what a command does. */
  description?: string;
  /** A small picture or icon at the start of the row. */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface MentionTrigger {
  /** The character that opens the list, such as `@`, `#` or `/`. */
  trigger: string;
  /**
   * The things to pick from, or a function that fetches them for what has been
   * typed. A list is filtered for you. Stop your request when the signal does.
   */
  items: readonly MentionItem[] | ((query: string, signal: AbortSignal) => readonly MentionItem[] | Promise<readonly MentionItem[]>);
  /** The name of the list, such as “People”. */
  label?: string;
  /** Only opens as the first thing in the box, as commands do. */
  atStart?: boolean;
  /**
   * For commands. Called instead of adding a mention. What you return takes the
   * place of what was typed; return nothing to remove it.
   */
  onSelect?: (item: MentionItem) => string | void;
}

export interface MentionInputOptions {
  /** What can be mentioned. */
  triggers: readonly MentionTrigger[];
  /** The text with markers, when you keep it. */
  value?: string;
  /** The starting text, with markers. */
  defaultValue?: string;
  /** Called on every change with the marked text, and with its parts. */
  onValueChange?: (value: string, parts: MentionText) => void;
  disabled?: boolean;
  readOnly?: boolean;
  /**
   * The most rows the list shows for a plain array.
   * @default 50
   */
  limit?: number;
  labels?: Partial<MentionLabels>;
}

interface Token {
  trigger: MentionTrigger;
  start: number;
  end: number;
  query: string;
}

/** The trigger and the word after it that the caret is at the end of. */
function findToken({ text, mentions }: MentionText, caret: number, triggers: readonly MentionTrigger[]): Token | undefined {
  const before = text.slice(0, caret);
  const start = before.search(/\S*$/);
  const open = before.charAt(start) === '(' ? start + 1 : start;
  const word = before.slice(open);
  const trigger = triggers.find((entry) => word.startsWith(entry.trigger));
  if (!trigger || (trigger.atStart && open !== 0)) return undefined;
  if (mentions.some((mention) => mention.start < caret && mention.end > open)) return undefined;
  return { trigger, start: open, end: caret, query: word.slice(trigger.trigger.length) };
}

/** Where a piece of the mirrored text is on screen. */
export function textRect(mirror: HTMLElement, start: number, end: number): DOMRect | undefined {
  const walker = document.createTreeWalker(mirror, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  let read = 0;
  let started = false;
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    const next = read + node.length;
    if (!started && start < next) {
      range.setStart(node, start - read);
      started = true;
    }
    if (started && end <= next) {
      range.setEnd(node, end - read);
      return range.getClientRects()[0];
    }
    read = next;
  }
  return undefined;
}

/**
 * A block behind the text that goes from one place on screen to another. It is
 * one element as big as both places, and only its window moves.
 */
function flyBlock(host: HTMLElement, from: DOMRect, to: DOMRect, keyframes: PropertyIndexedKeyframes, leaving: boolean): void {
  const home = host.getBoundingClientRect();
  const left = Math.min(from.left, to.left);
  const top = Math.min(from.top, to.top);
  const width = Math.max(from.right, to.right) - left;
  const height = Math.max(from.bottom, to.bottom) - top;
  const window = (rect: DOMRect, round: number): string =>
    `inset(${rect.top - top}px ${left + width - rect.right}px ${top + height - rect.bottom}px ${rect.left - left}px round ${round}px)`;
  const block = document.createElement('span');
  block.setAttribute('aria-hidden', 'true');
  block.dataset.slot = 'mention-input-flight';
  block.className = 'pointer-events-none absolute bg-primary-soft forced-colors:hidden';
  Object.assign(block.style, {
    left: `${left - home.left - host.clientLeft}px`,
    top: `${top - home.top - host.clientTop}px`,
    width: `${width}px`,
    height: `${height}px`,
    clipPath: window(to, 4),
  });
  host.prepend(block);
  const animation = motion(block, { ...keyframes, clipPath: [window(from, leaving ? 4 : 8), window(to, 4)] }, leaving ? { duration: 140 } : { spring: 'move' });
  if (animation) animation.finished.finally(() => block.remove()).catch(() => undefined);
  else block.remove();
}

interface Found {
  key: string;
  items: readonly MentionItem[];
  status: 'loading' | 'done' | 'failed';
}

/**
 * Everything behind a MentionInput, for a text box of your own. Spread
 * `textareaProps` on a textarea, and render `MentionHighlights` and
 * `MentionList` next to it, inside a box that is `relative`.
 */
export function useMentionInput({
  triggers,
  value: ownValue,
  defaultValue = '',
  onValueChange,
  disabled = false,
  readOnly = false,
  limit = 50,
  labels: ownLabels,
}: MentionInputOptions) {
  const labels = useLabels('mention-input', mentionLabels, ownLabels);
  const locale = useLocale();
  const listId = useId();
  const heads = triggers.map((entry) => entry.trigger);
  const [value, setValue] = useControllableState({
    value: ownValue,
    defaultValue,
    onChange: (next: string) => onValueChange?.(next, parseMentions(next, heads)),
  });
  const parts = parseMentions(value, heads);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const mirror = useRef<HTMLDivElement>(null);
  const initial = useRef(defaultValue);
  const [selection, setSelection] = useState<readonly [number, number]>([0, 0]);
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState<number>();
  const [cursor, setCursor] = useState({ key: '', index: 0 });
  const [found, setFound] = useState<Found>({ key: '', items: [], status: 'done' });
  // What the value was for each text, so that undo brings the mentions back.
  const remembered = useRef(new Map<string, string>());
  const expected = useRef<{ text: string; value: string }>(undefined);
  const after = useRef<{ caret?: number; landing?: { at: number; from: DOMRect }; gone?: DOMRect[] }>({});

  const caret = selection[0];
  const token = focused && !disabled && !readOnly && selection[0] === selection[1] ? findToken(parts, caret, triggers) : undefined;
  const live = token && token.start !== dismissed ? token : undefined;
  const source = live?.trigger.items;
  const fetched = typeof source === 'function';
  const key = live ? `${live.trigger.trigger} ${live.query}` : '';

  const latest = useRef(live);
  useLayoutEffect(() => {
    latest.current = live;
  });

  useEffect(() => {
    const at = latest.current;
    if (!fetched || !at || typeof at.trigger.items !== 'function') return;
    const stop = new AbortController();
    const settle = (items: readonly MentionItem[], status: Found['status']): void => {
      if (!stop.signal.aborted) setFound({ key, items, status });
    };
    try {
      const result = at.trigger.items(at.query, stop.signal);
      if (result instanceof Promise) {
        // The rows from the last letter stay until the new ones are here.
        setFound((last) => ({ key, items: last.key.startsWith(`${at.trigger.trigger} `) ? last.items : [], status: 'loading' }));
        result.then(
          (items) => settle(items, 'done'),
          () => settle([], 'failed'),
        );
      } else settle(result, 'done');
    } catch {
      settle([], 'failed');
    }
    return () => stop.abort();
  }, [key, fetched]);

  const query = live?.query.toLocaleLowerCase(locale) ?? '';
  const items: readonly MentionItem[] = !live
    ? []
    : typeof source === 'function'
      ? found.key.startsWith(`${live.trigger.trigger} `)
        ? found.items
        : []
      : (source ?? []).filter((item) => `${item.label} ${item.id}`.toLocaleLowerCase(locale).includes(query)).slice(0, limit);
  const status: Found['status'] = !fetched ? 'done' : found.key === key ? found.status : 'loading';
  const open = Boolean(live);
  const enabled = items.map((item, index) => (item.disabled ? -1 : index)).filter((index) => index >= 0);
  const wanted = cursor.key === key ? cursor.index : 0;
  const active = enabled.includes(wanted) ? wanted : (enabled[0] ?? -1);
  const setActive = (index: number): void => setCursor({ key, index });

  useEffect(() => {
    prepareAnnouncer();
  }, []);

  const count = items.length;
  useEffect(() => {
    if (!open || status === 'loading') return;
    announce(status === 'failed' ? labels.failed : count ? fillLabel(locale, labels.results, { count }) : labels.none);
  }, [open, status, count, key, labels, locale]);

  useEffect(() => {
    if (open && active >= 0) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [open, active, listId]);

  const remember = (text: string, marked: string): void => {
    const map = remembered.current;
    map.delete(text);
    map.set(text, marked);
    if (map.size > 100) map.delete(map.keys().next().value!);
  };

  const rectOf = (mention: Mention): DOMRect | undefined => (mirror.current ? textRect(mirror.current, mention.start, mention.end) : undefined);

  /** Replaces a range through the browser's own editing, so that undo still works. */
  const edit = (from: number, to: number, insert: MentionText): void => {
    const element = textarea.current;
    if (!element || disabled || readOnly) return;
    const next = replaceRange(parts, from, to, insert);
    const marked = serializeMentions(next);
    remember(parts.text, value);
    expected.current = { text: next.text, value: marked };
    element.focus();
    element.setSelectionRange(from, to);
    const typed = insert.text ? document.execCommand('insertText', false, insert.text) : document.execCommand('delete');
    if (!typed || element.value !== next.text) {
      expected.current = undefined;
      after.current.caret = next.caret;
      setValue(marked);
    }
    setSelection([next.caret, next.caret]);
  };

  const choose = (index: number): void => {
    const item = items[index];
    if (!live || !item || item.disabled) return;
    const { trigger, start, end } = live;
    const spaced = /^\s/.test(parts.text.slice(end));
    if (trigger.onSelect) {
      const text = trigger.onSelect(item) ?? '';
      edit(start, end, { text, mentions: [] });
      return;
    }
    const shown = `${trigger.trigger}${item.label}`;
    const row = document.getElementById(`${listId}-${index}`);
    if (row) after.current.landing = { at: start, from: row.getBoundingClientRect() };
    edit(start, end, {
      text: spaced ? shown : `${shown} `,
      mentions: [{ trigger: trigger.trigger, id: item.id, label: item.label, start: 0, end: shown.length }],
    });
    announce(labels.added.replace('{name}', item.label));
  };

  useLayoutEffect(() => {
    const element = textarea.current;
    const { caret: place, landing, gone } = after.current;
    after.current = {};
    if (!element) return;
    if (place !== undefined) element.setSelectionRange(place, place);
    const host = element.parentElement;
    if (!host) return;
    for (const rect of gone ?? []) {
      const start = new DOMRect(rect.left, rect.top, 0, rect.height);
      flyBlock(host, rect, start, { opacity: [1, 0] }, true);
    }
    if (!landing || prefersReducedMotion() || !mirror.current) return;
    const piece = mirror.current.querySelector<HTMLElement>(`[data-at="${landing.at}"]`);
    const to = piece?.getClientRects()[0];
    if (!piece || !to) return;
    flyBlock(host, landing.from, to, { backgroundColor: ['var(--color-accent)', 'var(--color-primary-soft)'] }, false);
    // The word's own tint waits for the block to get there.
    motion(piece, { backgroundColor: ['transparent', 'transparent'] }, { duration: 260 });
  });

  useEffect(() => {
    const form = textarea.current?.form;
    if (!form) return;
    const reset = (): void => setValue(initial.current);
    form.addEventListener('reset', reset);
    return () => form.removeEventListener('reset', reset);
  }, [setValue]);

  /** Keeps the caret and the ends of a selection out of the middle of a mention. */
  const snap = (element: HTMLTextAreaElement): void => {
    let { selectionStart: start, selectionEnd: end } = element;
    for (const mention of parts.mentions) {
      if (start === end && start > mention.start && start < mention.end) {
        start = end = start - mention.start < mention.end - start ? mention.start : mention.end;
        break;
      }
      if (start === end) continue;
      if (start > mention.start && start < mention.end) start = mention.start;
      if (end > mention.start && end < mention.end) end = mention.end;
    }
    if (start !== element.selectionStart || end !== element.selectionEnd) element.setSelectionRange(start, end, element.selectionDirection);
    setSelection((last) => (last[0] === start && last[1] === end ? last : [start, end]));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    // Enter and Escape belong to the input method while it is composing.
    if (event.defaultPrevented || isComposing(event)) return;
    const element = event.currentTarget;
    const { selectionStart: start, selectionEnd: end } = element;
    if (live && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setDismissed(live.start);
        return;
      }
      if (enabled.length) {
        const at = enabled.indexOf(active);
        if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
          event.preventDefault();
          setActive(enabled[(at + (event.key === 'ArrowDown' ? 1 : enabled.length - 1)) % enabled.length]!);
          return;
        }
        if ((event.key === 'Enter' || event.key === 'Tab') && !event.shiftKey) {
          event.preventDefault();
          choose(active);
          return;
        }
      }
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (start === end && (event.key === 'Backspace' || event.key === 'Delete')) {
      // Selecting the whole piece first lets the browser delete it, undo and all.
      const back = event.key === 'Backspace';
      const mention = parts.mentions.find((entry) => (back ? entry.end : entry.start) === start);
      if (mention) element.setSelectionRange(mention.start, mention.end);
      return;
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      const rtl = getComputedStyle(element).direction === 'rtl';
      const forward = (event.key === 'ArrowRight') !== rtl;
      const backward = element.selectionDirection === 'backward';
      const focus = backward ? start : end;
      const anchor = backward ? end : start;
      if (start !== end && !event.shiftKey) return;
      const mention = parts.mentions.find((entry) => (forward ? entry.start : entry.end) === focus);
      if (!mention) return;
      event.preventDefault();
      const to = forward ? mention.end : mention.start;
      if (event.shiftKey) element.setSelectionRange(Math.min(anchor, to), Math.max(anchor, to), to < anchor ? 'backward' : 'forward');
      else element.setSelectionRange(to, to);
      snap(element);
    }
  };

  const onChange = (event: ChangeEvent<HTMLTextAreaElement>): void => {
    const element = event.currentTarget;
    const text = element.value;
    const kind = (event.nativeEvent as InputEvent).inputType ?? '';
    const known = expected.current;
    expected.current = undefined;
    remember(parts.text, value);
    setSelection([element.selectionStart, element.selectionEnd]);
    setDismissed((last) => (last !== undefined && text.charAt(last) && element.selectionStart > last ? last : undefined));
    let marked: string | undefined;
    if (known?.text === text) marked = known.value;
    else if (kind.startsWith('history')) marked = remembered.current.get(text);
    if (marked === undefined) {
      const next = applyEdit(parts, text, element.selectionEnd);
      // Cutting into a mention took more than the browser did.
      if (next.text !== text) {
        after.current.caret = next.caret;
        setSelection([next.caret, next.caret]);
      }
      marked = serializeMentions(next);
    }
    const kept = new Set(parseMentions(marked, heads).mentions.map((mention) => mention.id));
    if (kind.startsWith('delete')) {
      after.current.gone = parts.mentions.filter((mention) => !kept.has(mention.id)).flatMap((mention) => rectOf(mention) ?? []);
    }
    setValue(marked);
  };

  const onCopy = (event: ClipboardEvent<HTMLTextAreaElement>): void => {
    const { selectionStart: start, selectionEnd: end } = event.currentTarget;
    const inside = parts.mentions.filter((mention) => mention.start >= start && mention.end <= end);
    if (!inside.length) return;
    const piece = {
      text: parts.text.slice(start, end),
      mentions: inside.map((mention) => ({ ...mention, start: mention.start - start, end: mention.end - start })),
    };
    // Other places get the plain words. This box also gets who was meant.
    event.clipboardData.setData('text/plain', piece.text);
    event.clipboardData.setData('application/x-snitt-mentions', serializeMentions(piece));
    event.preventDefault();
    if (event.type === 'cut' && !readOnly) edit(start, end, { text: '', mentions: [] });
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>): void => {
    const marked = event.clipboardData.getData('application/x-snitt-mentions');
    if (event.defaultPrevented || !marked || readOnly) return;
    event.preventDefault();
    const { selectionStart, selectionEnd } = event.currentTarget;
    edit(selectionStart, selectionEnd, parseMentions(marked, heads));
  };

  const textareaProps = {
    ref: textarea,
    value: parts.text,
    'aria-autocomplete': 'list' as const,
    'aria-controls': open ? listId : undefined,
    'aria-activedescendant': open && active >= 0 ? `${listId}-${active}` : undefined,
    onChange,
    onKeyDown,
    onCopy,
    onCut: onCopy,
    onPaste,
    onSelect: (event: SyntheticEvent<HTMLTextAreaElement>) => snap(event.currentTarget),
    onFocus: (event: FocusEvent<HTMLTextAreaElement>) => {
      setFocused(true);
      setSelection([event.currentTarget.selectionStart, event.currentTarget.selectionEnd]);
    },
    onBlur: () => setFocused(false),
    onCompositionEnd: (event: CompositionEvent<HTMLTextAreaElement>) => snap(event.currentTarget),
  };

  const start = live?.start;
  const anchor = useMemo(
    () =>
      start === undefined
        ? null
        : {
            getBoundingClientRect: (): DOMRect =>
              (mirror.current && textRect(mirror.current, start, start + 1)) ?? textarea.current?.getBoundingClientRect() ?? new DOMRect(),
          },
    [start],
  );

  return {
    /** The marked text. */
    value,
    /** The shown text. */
    text: parts.text,
    mentions: parts.mentions,
    setValue,
    textareaProps,
    /** Types a trigger at the caret, as a toolbar button would. */
    insertTrigger: (trigger: string): void => {
      const element = textarea.current;
      if (!element) return;
      const { selectionStart: from, selectionEnd: to } = element;
      const space = from > 0 && !/\s$/.test(parts.text.slice(0, from)) ? ' ' : '';
      setDismissed(undefined);
      setFocused(true);
      edit(from, to, { text: `${space}${trigger}`, mentions: [] });
    },
    mirrorRef: mirror,
    list: {
      id: listId,
      open,
      items,
      active,
      status,
      setActive,
      choose,
      anchor,
      label: live?.trigger.label ?? labels.suggestions,
      dismiss: () => setDismissed(live?.start),
    },
    labels,
  };
}

export type MentionInputState = ReturnType<typeof useMentionInput>;
