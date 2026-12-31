/*
 * The text of a MentionInput, without React, so a server can read it too.
 * A mention is kept in the value as `@[Maja Lindqvist](staff_1)`. The box shows
 * `@Maja Lindqvist` and knows where that piece starts and ends.
 */

export interface Mention {
  /** The character it was written with, such as `@`. */
  trigger: string;
  /** The id of what was picked. */
  id: string;
  /** What the box shows after the trigger. */
  label: string;
  /** Where it starts in the shown text. */
  start: number;
  /** Where it ends in the shown text, not included. */
  end: number;
}

export interface MentionText {
  /** The text as the box shows it. */
  text: string;
  /** The mentions in it, in reading order. */
  mentions: Mention[];
}

const DEFAULT_TRIGGERS = ['@', '#', '/'];

const special = /[.*+?^${}()|[\]\\]/g;

const escapeLabel = (label: string): string => label.replace(/[\r\n]+/g, ' ').replace(/[\\\]]/g, '\\$&');
const escapeId = (id: string): string => id.replace(/[\\)]/g, '\\$&');
const unescape = (text: string): string => text.replace(/\\(.)/g, '$1');

/** Reads a value with markers into the shown text and its mentions. */
export function parseMentions(value: string, triggers: readonly string[] = DEFAULT_TRIGGERS): MentionText {
  const heads = triggers.map((trigger) => trigger.replace(special, '\\$&')).join('|');
  const marker = new RegExp(`(${heads || '@'})\\[((?:\\\\.|[^\\]\\\\])*)\\]\\(((?:\\\\.|[^)\\\\])*)\\)`, 'g');
  const mentions: Mention[] = [];
  let text = '';
  let read = 0;
  for (const found of value.matchAll(marker)) {
    const [whole, trigger = '', label = '', id = ''] = found;
    text += value.slice(read, found.index);
    const start = text.length;
    text += `${trigger}${unescape(label)}`;
    mentions.push({ trigger, id: unescape(id), label: unescape(label), start, end: text.length });
    read = found.index + whole.length;
  }
  return { text: text + value.slice(read), mentions };
}

/** Writes the shown text and its mentions back as one plain string with markers. */
export function serializeMentions({ text, mentions }: MentionText): string {
  let value = '';
  let read = 0;
  for (const { trigger, id, label, start, end } of mentions) {
    value += `${text.slice(read, start)}${trigger}[${escapeLabel(label)}](${escapeId(id)})`;
    read = end;
  }
  return value + text.slice(read);
}

/** Puts `insert` where `from` to `to` was. A mention the range cuts into goes as a whole. */
export function replaceRange(
  { text, mentions }: MentionText,
  from: number,
  to: number,
  insert: MentionText,
): MentionText & { caret: number } {
  let start = from;
  let end = to;
  for (const mention of mentions) {
    if (mention.start < to && mention.end > from) {
      start = Math.min(start, mention.start);
      end = Math.max(end, mention.end);
    }
  }
  const shift = start + insert.text.length - end;
  return {
    text: `${text.slice(0, start)}${insert.text}${text.slice(end)}`,
    mentions: [
      ...mentions.filter((mention) => mention.end <= start),
      ...insert.mentions.map((mention) => ({ ...mention, start: mention.start + start, end: mention.end + start })),
      ...mentions.filter((mention) => mention.start >= end).map((mention) => ({ ...mention, start: mention.start + shift, end: mention.end + shift })),
    ],
    caret: start + insert.text.length,
  };
}

/**
 * Works out what the person changed from the old text and the new one. The
 * caret says which of two equal letters was typed.
 */
export function applyEdit(before: MentionText, text: string, caret: number): MentionText & { caret: number } {
  const old = before.text;
  let tail = text.length - caret;
  if (tail > old.length || old.slice(old.length - tail) !== text.slice(caret)) tail = 0;
  const most = Math.min(old.length, text.length) - tail;
  let head = 0;
  while (head < most && old[head] === text[head]) head += 1;
  while (tail < Math.min(old.length, text.length) - head && old[old.length - tail - 1] === text[text.length - tail - 1]) tail += 1;
  return replaceRange(before, head, old.length - tail, { text: text.slice(head, text.length - tail), mentions: [] });
}
