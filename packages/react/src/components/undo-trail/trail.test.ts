import { describe, expect, it } from 'vitest';
import { isOpen, redoSet, undoSet, type UndoEntry } from './trail.ts';

const entries: UndoEntry[] = [
  { id: 'publish', title: 'Published', needs: ['text', 'photos'] },
  { id: 'price', title: 'Changed a price' },
  { id: 'photos', title: 'Added photos', needs: ['page'] },
  { id: 'text', title: 'Wrote the text', needs: ['page'] },
  { id: 'page', title: 'Created a page' },
];

describe('undoSet', () => {
  it('takes along everything built on it, the newest first', () => {
    expect(undoSet(entries, 'page', [])).toEqual(['publish', 'photos', 'text', 'page']);
    expect(undoSet(entries, 'text', [])).toEqual(['publish', 'text']);
    expect(undoSet(entries, 'price', [])).toEqual(['price']);
  });

  it('leaves out what is already gone, and does not need the order', () => {
    expect(undoSet(entries, 'page', ['publish', 'photos'])).toEqual(['text', 'page']);
    expect(undoSet([...entries].reverse(), 'page', [])).toHaveLength(4);
  });

  it('ends when two steps need each other', () => {
    expect(undoSet([{ id: 'a', title: 'A', needs: ['b'] }, { id: 'b', title: 'B', needs: ['a'] }], 'a', [])).toEqual(['a', 'b']);
  });
});

describe('redoSet', () => {
  it('puts back what it was built on first', () => {
    expect(redoSet(entries, 'publish', ['publish', 'photos', 'text', 'page'])).toEqual(['page', 'text', 'photos', 'publish']);
    expect(redoSet(entries, 'text', ['publish', 'text'])).toEqual(['text']);
  });
});

describe('isOpen', () => {
  it('knows free, final and running out', () => {
    const at = Date.parse('2026-06-10T09:00:00Z');
    expect(isOpen({ id: 'a', title: 'A' }, at)).toBe(true);
    expect(isOpen({ id: 'a', title: 'A', until: false }, at)).toBe(false);
    expect(isOpen({ id: 'a', title: 'A', until: '2026-06-10T09:00:01Z' }, at)).toBe(true);
    expect(isOpen({ id: 'a', title: 'A', until: '2026-06-10T09:00:00Z' }, at)).toBe(false);
  });
});
