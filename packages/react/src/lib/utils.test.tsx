import { describe, expect, it } from 'vitest';
import { cn } from './utils.ts';

describe('cn', () => {
  it.each([
    [['rounded-loose', 'rounded-lg'], 'rounded-lg'],
    [['rounded-lg', 'rounded-loose'], 'rounded-loose'],
    [['rounded-cut', 'rounded-[3px]'], 'rounded-[3px]'],
    [['rounded-t-cut', 'rounded-t-md'], 'rounded-t-md'],
  ])('keeps the last of %j', (classes, merged) => {
    expect(cn(...classes)).toBe(merged);
  });
});
