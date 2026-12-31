import { act, type ComponentType } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from './a11y.ts';

type ExampleModule = { default: ComponentType };

const nameOf = (path: string): string => path.replace(/^.*\/|\.tsx$/g, '');

/**
 * The checks every documented example has to pass. Examples are what people
 * copy, so they are held to the same standard as the components.
 *
 *   describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));
 */
export function describeExamples(modules: Record<string, unknown>): void {
  const examples = Object.entries(modules as Record<string, ExampleModule>);

  // A page is reused by the next file, so a system preference left on by one
  // would change the colours the next one is checked in.
  beforeAll(async () => {
    await commands.emulateMedia({ colorScheme: null, contrast: null, forcedColors: null, reducedMotion: null });
  });

  describe.each(examples.map(([path, module]) => [nameOf(path), module.default] as const))(
    'example %s',
    (_name, Example) => {
      let logged: MockInstance[] = [];
      const messages = (): string[] =>
        logged.flatMap((spy) => spy.mock.calls.map((call) => call.map(String).join(' ')));

      beforeEach(() => {
        logged = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
      });

      afterEach(async () => {
        logged.forEach((spy) => spy.mockRestore());
        await page.viewport(1024, 768);
      });

      it.each(['light', 'dark'])('has no accessibility violations in %s', async (mode) => {
        document.documentElement.className = mode;
        await render(<Example />);
        expect((await findViolations()).join('\n')).toBe('');
        expect(messages()).toEqual([]);
      });

      it('fits a 320 pixel screen, also right to left', async () => {
        await page.viewport(320, 640);
        await render(<Example />);
        for (const direction of ['ltr', 'rtl']) {
          document.documentElement.dir = direction;
          await settled();
          expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
        }
      });

      it('hydrates server markup without a mismatch', async () => {
        const container = document.createElement('div');
        document.body.append(container);
        container.innerHTML = renderToString(<Example />);
        const recovered: string[] = [];
        const root = await act(async () =>
          hydrateRoot(container, <Example />, {
            onRecoverableError: (error) => recovered.push(String(error)),
          }),
        );
        expect(recovered).toEqual([]);
        await act(async () => root.unmount());
        container.remove();
      });
    },
  );
}
