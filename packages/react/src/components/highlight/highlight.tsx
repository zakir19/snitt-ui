import type { ComponentProps, ReactNode } from 'react';
import { cn } from '../../lib/utils.ts';

export interface HighlightOptions {
  /**
   * Treat letters with and without accents as the same, so “malmo” finds “Malmö”.
   * @default true
   */
  ignoreAccents?: boolean;
  /**
   * Only match letters in the same case.
   * @default false
   */
  caseSensitive?: boolean;
}

/** Start and end of one match, as string positions. The end is not included. */
export type HighlightRange = [start: number, end: number];

function foldText(text: string, { ignoreAccents = true, caseSensitive = false }: HighlightOptions) {
  let folded = '';
  // Where each folded unit came from. Folding changes lengths: “é” can be one
  // or two units on the way in and is one on the way out.
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;
  for (const character of text) {
    let next: string = ignoreAccents ? character.normalize('NFD').replace(/\p{M}/gu, '') : character;
    if (!caseSensitive) next = next.toLowerCase();
    if (ignoreAccents) next = next.replace(/\p{M}/gu, '');
    const end = index + character.length;
    if (!next && ends.length) ends[ends.length - 1] = end;
    for (let unit = 0; unit < next.length; unit++) {
      starts.push(index);
      ends.push(end);
    }
    folded += next;
    index = end;
  }
  return { folded, starts, ends };
}

/** Where the words appear in the text. Overlapping and touching matches are joined into one. */
export function highlightRanges(
  text: string,
  query: string | readonly string[],
  options: HighlightOptions = {},
): HighlightRange[] {
  const words = (typeof query === 'string' ? [query] : query).map((word) => foldText(word.trim(), options).folded);
  if (!words.some(Boolean)) return [];
  const { folded, starts, ends } = foldText(text, options);

  const found: HighlightRange[] = [];
  for (const word of words) {
    if (!word) continue;
    for (let at = folded.indexOf(word); at !== -1; at = folded.indexOf(word, at + word.length)) {
      found.push([starts[at]!, ends[at + word.length - 1]!]);
    }
  }
  found.sort((a, b) => a[0] - b[0]);

  const joined: HighlightRange[] = [];
  for (const [start, end] of found) {
    const last = joined.at(-1);
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else joined.push([start, end]);
  }
  return joined;
}

export interface MarkProps extends ComponentProps<'mark'> {
  /**
   * Draws the marker across the words once, when they first appear. For a phrase
   * you want someone to notice, not for search results.
   * @default false
   */
  draw?: boolean;
}

/** One marked stretch of text, as a real `<mark>`. */
function Mark({ draw = false, className, ...props }: MarkProps) {
  return (
    <mark
      data-slot="mark"
      className={cn(
        // No padding: it would push the letters apart in the middle of a word.
        'box-decoration-clone rounded-cut bg-warning text-warning-foreground',
        'forced-colors:forced-color-adjust-none forced-colors:bg-[Mark] forced-colors:text-[MarkText]',
        draw && [
          'bg-transparent bg-linear-to-r from-warning to-warning bg-position-[left] bg-size-[100%_100%] bg-no-repeat rtl:bg-position-[right]',
          '[transition:background-size_480ms_var(--ease-glide)_200ms] starting:bg-size-[0%_100%] motion-reduce:transition-none motion-reduce:starting:bg-size-[100%_100%]',
          'forced-colors:bg-none',
        ],
        className,
      )}
      {...props}
    />
  );
}

export interface HighlightProps extends Omit<ComponentProps<'span'>, 'children'>, HighlightOptions {
  /** The text to show. Plain text only: it is never read as HTML. */
  children: string;
  /** The word or words to mark. Empty words are ignored. */
  query: string | readonly string[];
  /**
   * Draws each mark once, when it first appears.
   * @default false
   */
  draw?: boolean;
  /** Extra classes for every mark. */
  markClassName?: string;
}

/** Shows text with the words someone searched for marked in it. */
function Highlight({
  children,
  query,
  ignoreAccents,
  caseSensitive,
  draw,
  markClassName,
  ...props
}: HighlightProps) {
  const parts: ReactNode[] = [];
  let from = 0;
  for (const [start, end] of highlightRanges(children, query, { ignoreAccents, caseSensitive })) {
    if (start > from) parts.push(children.slice(from, start));
    parts.push(
      <Mark key={start} draw={draw} className={markClassName}>
        {children.slice(start, end)}
      </Mark>,
    );
    from = end;
  }
  if (from < children.length) parts.push(children.slice(from));
  return (
    <span data-slot="highlight" {...props}>
      {parts}
    </span>
  );
}

export { Highlight, Mark };
