import { describe, expect, it } from 'vitest';
import { defineLabels, fillLabel, pickLabel } from './labels.ts';

const labels = defineLabels({
  page: 'Page {page} of {count}',
  selected: { one: '{count} row selected', other: '{count} rows selected' },
});

describe('fillLabel', () => {
  it('fills every place and writes numbers the way the language does', () => {
    expect(fillLabel('en-US', labels.page, { page: 3, count: 1200 })).toBe('Page 3 of 1,200');
    expect(fillLabel('sv-SE', 'Sida {page} av {count}', { page: 3, count: 1200 })).toBe('Sida 3 av 1\u00a0200');
  });

  it('takes the plural form that fits', () => {
    expect(fillLabel('en-US', labels.selected, { count: 1 })).toBe('1 row selected');
    expect(fillLabel('en-US', labels.selected, { count: 2 })).toBe('2 rows selected');
    const polish = { one: '{count} plik', few: '{count} pliki', many: '{count} plików', other: '{count} pliku' };
    expect([1, 3, 5].map((count) => fillLabel('pl-PL', polish, { count }))).toEqual(['1 plik', '3 pliki', '5 plików']);
  });

  it('uses other for a form that is missing, and leaves unknown places alone', () => {
    expect(fillLabel('pl-PL', { other: '{count} plików' }, { count: 3 })).toBe('3 plików');
    expect(fillLabel('en-US', 'Remove {name}', {})).toBe('Remove {name}');
  });

  it('does not read a value as a pattern', () => {
    expect(fillLabel('en-US', 'Remove {name}', { name: '$& {name}' })).toBe('Remove $& {name}');
  });
});

it('keeps the places open for a number that is drawn by a component', () => {
  expect(pickLabel('en-US', labels.selected, 1).split('{count}')).toEqual(['', ' row selected']);
});
