import { describe, expect, it } from 'vitest';
import { markNew, matchWords, wordsOf } from './words.ts';

const match = (before: string, after: string) => {
  const [a, b] = [before, after].map((text) => wordsOf(text).map((word) => word.text)) as [string[], string[]];
  const { from, gone } = matchWords(a, b);
  return { kept: b.filter((_, index) => from[index]! >= 0), added: b.filter((_, index) => from[index]! < 0), gone: gone.map((index) => a[index]) };
};

describe('matchWords', () => {
  it('keeps what both have and says what came and went', () => {
    expect(match('We expect more on Thursday', 'More arrive on Thursday')).toEqual({ kept: ['More', 'on', 'Thursday'], added: ['arrive'], gone: ['We', 'expect'] });
  });

  it('finds a sentence again after it moved, short words and all', () => {
    expect(match('Rain is out. Weight is low.', 'Weight is low. Rain is out.').added).toEqual([]);
  });

  it('lets no full stop travel without its word', () => {
    const { kept } = match('Send it today.', 'Send it today or tomorrow.');
    expect(kept).toEqual(['Send', 'it', 'today']);
  });

  it('cuts languages that write without spaces', () => {
    expect(wordsOf('東京で会いましょう').length).toBeGreaterThan(2);
  });
});

describe('markNew', () => {
  it('gives back the whole text, with new words together', () => {
    const stretches = markNew('Your order is late.', 'Your order from Monday is late, sorry.');
    expect(stretches.map((stretch) => stretch.text).join('')).toBe('Your order from Monday is late, sorry.');
    expect(stretches.filter((stretch) => stretch.added).map((stretch) => stretch.text.trim())).toEqual(['from Monday', 'sorry.']);
  });

  it('keeps line breaks and the spaces at the ends', () => {
    const after = '  One.\n\nTwo new. ';
    expect(markNew('One.\n\nTwo.', after).map((stretch) => stretch.text).join('')).toBe(after);
  });

  it('marks everything when there was nothing', () => {
    expect(markNew('', 'All new')).toEqual([{ text: 'All new', added: true }]);
  });
});
