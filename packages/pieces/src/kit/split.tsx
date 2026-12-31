import { Fragment, type CSSProperties, type ReactNode } from 'react';

/** Scripts whose letters join up or stack. Cutting them apart breaks the word. */
const JOINED = /[\u0590-\u08FF\u0900-\u0DFF\u0E00-\u0FFF\u1000-\u109F\u1780-\u17FF\uFB1D-\uFEFC]/;

let segmenter: Intl.Segmenter | undefined;

/** Letters as people see them: an emoji or an accented letter is one. */
export function letters(text: string): string[] {
  segmenter ??= new Intl.Segmenter('en', { granularity: 'grapheme' });
  return Array.from(segmenter.segment(text), ({ segment }) => segment);
}

/** Custom properties for a `style`, such as `vars({ '--i': 2 })`. */
export function vars(values: Record<`--${string}`, string | number | undefined>): CSSProperties {
  return values as CSSProperties;
}

export interface SplitProps {
  /** The text to cut up. */
  children: string;
  /** What one piece is. Scripts with joined letters are always cut by word. */
  by?: 'letter' | 'word';
  /** Extra class on every piece. */
  className?: string;
  /** Draws a piece yourself. Leave it out to get a plain span. */
  render?: (part: { text: string; index: number; word: number }) => ReactNode;
}

/**
 * Cuts text into words and letters that can move on their own. Screen readers
 * and search engines get the whole sentence once, not a row of letters.
 *
 * Every piece has `--i`, its place in the whole text, and `--w`, the place of
 * its word. The wrapper has `--n`, the number of pieces.
 */
export function Split({ children, by = 'letter', className = '', render }: SplitProps) {
  const byWord = by === 'word' || JOINED.test(children);
  const words = children.split(/(\s+)/).filter(Boolean);
  let index = 0;
  let word = -1;
  const parts = words.map((text, at) => {
    if (/^\s+$/.test(text)) return <Fragment key={`space ${at}`}> </Fragment>;
    word += 1;
    const own = word;
    const piece = (content: string, base: string): ReactNode => {
      const place = index;
      index += 1;
      return render ? (
        <Fragment key={place}>{render({ text: content, index: place, word: own })}</Fragment>
      ) : (
        <span key={place} className={`${base} ${className}`} style={vars({ '--i': place, '--w': own })}>
          {content}
        </span>
      );
    };
    if (byWord) return piece(text, 'sp-word');
    return (
      <span key={`word ${at}`} className="sp-word">
        {letters(text).map((letter) => piece(letter, 'sp-letter'))}
      </span>
    );
  });
  return (
    <>
      <span className="sp-sr">{children}</span>
      {/* The order of the pieces follows the language of the text, not of the page around it. */}
      <span aria-hidden="true" dir="auto" style={vars({ '--n': index })}>
        {parts}
      </span>
    </>
  );
}
