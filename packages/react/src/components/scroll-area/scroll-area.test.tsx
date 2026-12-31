import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { ScrollArea } from './scroll-area.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const region = page.getByRole('region', { name: 'Activity' });

function Example({ lines = 40, fade }: { lines?: number; fade?: boolean }) {
  return (
    <ScrollArea fade={fade} style={{ height: 160, width: 240 }} viewportProps={{ 'aria-label': 'Activity' }}>
      {Array.from({ length: lines }, (_, index) => (
        <p key={index}>Order {index + 1}</p>
      ))}
    </ScrollArea>
  );
}

const variable = (name: string) => getComputedStyle(region.element()).getPropertyValue(name);

describe('ScrollArea', () => {
  it('can be focused and scrolled by keyboard when it overflows', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.element(region).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.poll(() => region.element().scrollTop).toBeGreaterThan(0);
  });

  it('is not a tab stop when everything fits', async () => {
    await render(<Example lines={2} />);
    await expect.element(region).toHaveAttribute('tabindex', '-1');
  });

  it('knows how much is hidden on each side, and fades that', async () => {
    await render(<Example />);
    await expect.poll(() => variable('--scroll-area-overflow-y-end')).not.toBe('0px');
    expect(getComputedStyle(region.element()).maskImage).toContain('linear-gradient');
    region.element().scrollTop = 100000;
    await expect.poll(() => variable('--scroll-area-overflow-y-end')).toBe('0px');
  });

  it('can do without the fade', async () => {
    await render(<Example fade={false} />);
    expect(getComputedStyle(region.element()).maskImage).toBe('none');
  });
});
