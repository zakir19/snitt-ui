import { diffSequence } from '../diff-view/diff.ts';

/** One word or mark, and where it starts in the text. */
export interface Word {
  text: string;
  start: number;
}

export interface WordMatch {
  /** For every new word, the old one it came from, or -1 when it is new. */
  from: number[];
  /** The old words that are gone. */
  gone: number[];
}

/** Longer texts are exchanged as a whole. Nobody can follow this many words. */
export const MOST_WORDS = 500;

/**
 * Words also where no spaces are written. The language is fixed, so a server and a
 * browser always cut in the same places.
 */
export function wordsOf(text: string): Word[] {
  const segments = new Intl.Segmenter('en', { granularity: 'word' }).segment(text);
  return Array.from(segments, ({ segment, index }) => ({ text: segment, start: index })).filter(({ text: word }) => word.trim());
}

/**
 * Which words two texts share. First the ones in the same order, then the ones
 * that moved somewhere else, as when two sentences change places.
 */
export function matchWords(before: readonly string[], after: readonly string[]): WordMatch {
  const from: number[] = [];
  const gone: number[] = [];
  let old = 0;
  for (const op of diffSequence(before, after)) {
    if (op === 'same') from.push(old++);
    else if (op === 'add') from.push(-1);
    else gone.push(old++);
  }
  // Short words are everywhere, so only longer ones are the same word on the move.
  const moved = new Map<string, number[]>();
  for (const index of gone) {
    const word = before[index]!.toLowerCase();
    if (word.length > 3) moved.set(word, [...(moved.get(word) ?? []), index]);
  }
  const taken = new Set<number>();
  from.forEach((index, at) => {
    const found = index < 0 ? moved.get(after[at]!.toLowerCase())?.shift() : undefined;
    if (found === undefined) return;
    from[at] = found;
    taken.add(found);
  });
  // A full stop belongs to the word in front of it and does not cross the page alone.
  from.forEach((index, at) => {
    if (index < 0 || /[\p{L}\p{N}]/u.test(after[at]!) || (at > 0 && from[at - 1] === index - 1)) return;
    from[at] = -1;
    taken.delete(index);
    if (!gone.includes(index)) gone.push(index);
  });
  // The short words around it were part of the same phrase, so they come along.
  const free = new Set(gone.filter((index) => !taken.has(index)));
  const follow = (at: number, by: 1 | -1): void => {
    const next = at + by;
    const old = from[at]! + by;
    if (from[at]! < 0 || from[next] !== -1 || !free.has(old) || before[old]!.toLowerCase() !== after[next]!.toLowerCase()) return;
    from[next] = old;
    taken.add(old);
    free.delete(old);
  };
  for (let at = 0; at < from.length; at += 1) follow(at, 1);
  for (let at = from.length - 1; at > 0; at -= 1) follow(at, -1);
  return { from, gone: gone.filter((index) => !taken.has(index)) };
}

export interface Stretch {
  text: string;
  added: boolean;
}

/** The new text in stretches, with what the old one did not have marked. */
export function markNew(before: string, after: string): Stretch[] {
  const words = wordsOf(after);
  const { from } = matchWords(
    wordsOf(before).map((word) => word.text),
    words.map((word) => word.text),
  );
  const out: Stretch[] = [];
  let end = 0;
  words.forEach(({ text, start }, index) => {
    const last = out.at(-1);
    // A comma of its own is not news. One that follows new words belongs to them.
    const added = from[index]! < 0 && (/[\p{L}\p{N}]/u.test(text) || Boolean(last?.added));
    const gap = after.slice(end, start);
    // The space between two new words is new as well.
    if (last && last.added === added) last.text += gap + text;
    else if (last && last.added) out.push({ text: gap + text, added });
    else {
      if (last) last.text += gap;
      else if (gap) out.push({ text: gap, added: false });
      out.push({ text, added });
    }
    end = start + text.length;
  });
  const rest = after.slice(end);
  if (rest) out.push({ text: rest, added: false });
  return out;
}
