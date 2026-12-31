/** One coloured piece of a line. Text without a kind is plain. */
export interface CodeToken {
  text: string;
  kind?: 'keyword' | 'string' | 'number' | 'comment' | 'function' | 'type' | 'tag' | 'attribute' | 'constant' | 'punctuation';
}

/** A highlighter you bring: from code and language to one list of pieces per line. */
export type CodeHighlighter = (code: string, language: string | undefined) => CodeToken[][] | Promise<CodeToken[][]>;

/** Which lines, counted from 1: `[2, 3]` or `'2-3,8'`. */
export type LineRange = readonly number[] | string;

export interface LineOptions {
  numbers: boolean;
  start: number;
  wrap: boolean;
  highlighted: number[];
  added: number[];
  removed: number[];
}

export function linesOf(range: LineRange | undefined): number[] {
  if (range === undefined) return [];
  if (typeof range !== 'string') return [...range];
  return range.split(',').flatMap((part) => {
    const [from, to = from] = part.split('-').map(Number);
    if (!from || !to || to < from) return [];
    return Array.from({ length: to - from + 1 }, (_, index) => from + index);
  });
}

export function plainLines(code: string): CodeToken[][] {
  // The newline that ends a file is not a line of its own.
  return code
    .replace(/\r\n?/g, '\n')
    .replace(/\n$/, '')
    .split('\n')
    .map((text) => [{ text }]);
}

export const lineText = (line: readonly CodeToken[]): string => line.map((token) => token.text).join('');
