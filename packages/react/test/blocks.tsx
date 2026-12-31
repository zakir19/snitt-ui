import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from './a11y.ts';

/** The checks every block has to pass. A block is a whole screen, so it also has to fit every common width. */
export function describeBlock(name: string, Block: ComponentType): void {
  describe(`block ${name}`, () => {
    let logged: MockInstance[] = [];

    beforeEach(() => {
      logged = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    });

    afterEach(async () => {
      logged.forEach((spy) => spy.mockRestore());
      await page.viewport(1024, 768);
    });

    it.each(['light', 'dark'])('has no accessibility violations in %s', async (mode) => {
      document.documentElement.className = mode;
      await page.viewport(1280, 860);
      await render(<Block />);
      expect((await findViolations()).join('\n')).toBe('');
      expect(logged.flatMap((spy) => spy.mock.calls.map((call) => call.map(String).join(' ')))).toEqual([]);
    });

    it.each([320, 375, 768, 1280])('fits a screen %i pixels wide, also right to left', async (width) => {
      await page.viewport(width, 860);
      await render(<Block />);
      for (const direction of ['ltr', 'rtl']) {
        document.documentElement.dir = direction;
        await settled();
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      }
    });
  });
}
