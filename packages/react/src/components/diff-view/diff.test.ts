import { describe, expect, it } from 'vitest';
import { applyDecisions, diffSequence, diffTexts, diffWords, parsePatch, splitLines } from './diff.ts';

const hunks = (file: ReturnType<typeof diffTexts>) => file.blocks.filter((block) => block.kind === 'hunk');

describe('diffSequence', () => {
  it('finds the shortest script, removals first', () => {
    expect(diffSequence(['a', 'b', 'c'], ['a', 'x', 'c'])).toEqual(['same', 'del', 'add', 'same']);
    expect(diffSequence([], ['a'])).toEqual(['add']);
    expect(diffSequence(['a'], [])).toEqual(['del']);
    expect(diffSequence(['a', 'b'], ['a', 'b'])).toEqual(['same', 'same']);
  });

  it('rebuilds both sides whatever the input', () => {
    let seed = 7;
    const next = (limit: number): number => (seed = (seed * 48271) % 2147483647) % limit;
    for (let round = 0; round < 200; round += 1) {
      const before = Array.from({ length: next(30) }, () => 'abcd'[next(4)]!);
      const after = Array.from({ length: next(30) }, () => 'abcd'[next(4)]!);
      let i = 0;
      let j = 0;
      const old: string[] = [];
      const made: string[] = [];
      for (const op of diffSequence(before, after)) {
        if (op !== 'add') old.push(before[i++]!);
        if (op === 'same') expect(before[i - 1]).toBe(after[j]);
        if (op !== 'del') made.push(after[j++]!);
      }
      expect(old).toEqual(before);
      expect(made).toEqual(after);
    }
  });

  it('gives up on a total rewrite without freezing', () => {
    const before = Array.from({ length: 4000 }, (_, index) => `old ${index}`);
    const after = Array.from({ length: 4000 }, (_, index) => `new ${index}`);
    const ops = diffSequence(before, after);
    expect(ops.filter((op) => op === 'del')).toHaveLength(4000);
    expect(ops.filter((op) => op === 'add')).toHaveLength(4000);
  });
});

describe('diffTexts', () => {
  it('numbers lines and joins changes that are close together', () => {
    const file = diffTexts('1\n2\n3\n4\n5\n6\n7\n8\n', '1\nB\n3\nD\n5\n6\n7\nH\n');
    expect(hunks(file)).toHaveLength(2);
    expect(file.added).toBe(3);
    expect(file.removed).toBe(3);
    expect(splitLines('a\r\nb\rc\n')).toEqual(['a', 'b', 'c']);
  });

  it('applies only what was accepted', () => {
    const before = 'one\ntwo\nthree\nfour\nfive\nsix\n';
    const after = 'ONE\ntwo\nthree\nfour\nfive\nSIX\n';
    expect(applyDecisions(before, after, {})).toBe(before);
    expect(applyDecisions(before, after, { h1: 'accepted', h2: 'rejected' })).toBe('ONE\ntwo\nthree\nfour\nfive\nsix\n');
    expect(applyDecisions(before, after, { h1: 'accepted', h2: 'accepted' })).toBe(after);
  });
});

describe('parsePatch', () => {
  it('reads files, numbers and gaps', () => {
    const [file] = parsePatch('--- a/x.ts\n+++ b/x.ts\n@@ -10,3 +10,3 @@\n a\n-b\n+c\n d\n');
    expect(file?.name).toBe('x.ts');
    expect(file?.blocks[0]).toEqual({ kind: 'skip', count: 9 });
    expect(file?.added).toBe(1);
    expect(file?.removed).toBe(1);
  });

  it('takes a removed line of dashes for a line, not a new file', () => {
    const [file] = parsePatch('@@ -1,2 +1,1 @@\n--- old rule\n keep\n');
    expect(file?.removed).toBe(1);
  });

  it('keeps what has arrived of a patch that is still streaming', () => {
    const whole = '--- a/x\n+++ b/x\n@@ -1,3 +1,3 @@\n a\n-b\n+c\n d\n';
    for (let length = 0; length <= whole.length; length += 1) expect(() => parsePatch(whole.slice(0, length))).not.toThrow();
    expect(parsePatch('')).toEqual([]);
    expect(parsePatch('@@ -1,3 +1,3 @@\n a\n-b')[0]?.removed).toBe(1);
  });
});

describe('diffWords', () => {
  it('marks the words that differ', () => {
    const [before, after] = diffWords('return today > due;', 'return today >= due;')!;
    expect(before.map((segment) => segment.text).join('')).toBe('return today > due;');
    expect(after.filter((segment) => segment.changed).map((segment) => segment.text)).toEqual(['=']);
  });

  it('says nothing when the lines share too little', () => {
    expect(diffWords('alpha beta gamma', 'one two three')).toBeUndefined();
    expect(diffWords('a'.repeat(2000), 'b')).toBeUndefined();
  });
});
