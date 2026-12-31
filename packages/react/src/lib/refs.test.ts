import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { mergeRefs } from './refs.ts';

describe('mergeRefs', () => {
  it('fills every ref and clears it again', () => {
    const object = createRef<string>();
    const callback = vi.fn();
    const release = mergeRefs(object, callback, undefined)('element') as () => void;
    expect(object.current).toBe('element');
    expect(callback).toHaveBeenLastCalledWith('element');
    release();
    expect(object.current).toBeNull();
    expect(callback).toHaveBeenLastCalledWith(null);
  });

  it('runs the clean-up a ref returns instead of calling it with null', () => {
    const cleanup = vi.fn();
    const callback = vi.fn(() => cleanup);
    const release = mergeRefs(callback)('element') as () => void;
    release();
    expect(cleanup).toHaveBeenCalledOnce();
    expect(callback).toHaveBeenCalledOnce();
  });
});
