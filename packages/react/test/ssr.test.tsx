import type { ComponentType } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

const examples = import.meta.glob<{ default: ComponentType }>('../src/components/*/examples/*.tsx');

/** Runs in Node, where touching `window` or `document` during render throws. */
describe('server rendering', () => {
  it.each(Object.entries(examples).map(([path, load]) => [path.replace('../src/components/', ''), load] as const))(
    '%s',
    async (_path, load) => {
      const error = vi.spyOn(console, 'error').mockImplementation(() => {});
      const { default: Example } = await load();
      expect(renderToString(<Example />)).toBeTypeOf('string');
      expect(error.mock.calls).toEqual([]);
      error.mockRestore();
    },
  );
});
