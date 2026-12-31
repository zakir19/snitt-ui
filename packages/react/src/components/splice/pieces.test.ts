import { describe, expect, it } from 'vitest';
import { spliceText, togglePiece, type SpliceAnswer } from './pieces.ts';

const free: SpliceAnswer[] = [
  { id: 'a', name: 'A', pieces: [{ id: 'a1', text: 'One' }, { id: 'a2', text: 'Two' }] },
  { id: 'b', name: 'B', pieces: [{ id: 'b1', text: 'Uno' }] },
];
const parts: SpliceAnswer[] = [
  { id: 'a', name: 'A', pieces: [{ id: 'a1', text: 'Dear', part: 'greeting' }, { id: 'a2', text: 'Sorry', part: 'body' }, { id: 'a3', text: 'Regards', part: 'end' }] },
  { id: 'b', name: 'B', pieces: [{ id: 'b1', text: 'Hi', part: 'greeting' }, { id: 'b2', text: 'Oops', part: 'body' }, { id: 'b4', text: 'PS' }] },
];

describe('togglePiece', () => {
  it('joins pieces in the order they were taken', () => {
    expect(togglePiece(free, ['a2'], 'b1')).toEqual(['a2', 'b1']);
    expect(togglePiece(free, ['a2', 'b1'], 'a2')).toEqual(['b1']);
  });

  it('holds one of each part, in the order of the answers', () => {
    expect(togglePiece(parts, ['a1', 'a3'], 'b1')).toEqual(['b1', 'a3']);
    expect(togglePiece(parts, ['a1', 'a3'], 'b2')).toEqual(['a1', 'b2', 'a3']);
    expect(togglePiece(parts, ['a3'], 'b4')).toEqual(['a3', 'b4']);
    expect(togglePiece(parts, ['b4'], 'a1')).toEqual(['b4', 'a1']);
  });
});

describe('spliceText', () => {
  it('writes the answer and leaves out what no longer exists', () => {
    expect(spliceText(parts, ['b1', 'gone', 'a2'])).toBe('Hi\n\nSorry');
    expect(spliceText(parts, ['b1', 'a2'], ' ')).toBe('Hi Sorry');
  });
});
