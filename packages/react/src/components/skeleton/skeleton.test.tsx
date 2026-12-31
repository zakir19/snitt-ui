import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import SkeletonBasic from './examples/basic.tsx';
import { Skeleton, SkeletonReveal, SkeletonText } from './skeleton.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
const reveal = (loading: boolean) => (
  <SkeletonReveal loading={loading} fallback={<SkeletonText lines={2} />} data-testid="region">
    <p className="text-sm leading-5">
      Ready
      <br />
      now
    </p>
  </SkeletonReveal>
);

describe('Skeleton', () => {
  it('is hidden from screen readers', async () => {
    await render(<Skeleton data-testid="one" className="h-4" />);
    await expect.element(page.getByTestId('one')).toHaveAttribute('aria-hidden', 'true');
  });

  it('gives way to the content without a change of height, and says so once', async () => {
    const screen = await render(reveal(true));
    const region = page.getByTestId('region');
    await expect.element(region).toHaveAttribute('aria-busy', 'true');
    await expect.poll(said).toContain('Loading');
    const height = region.element().getBoundingClientRect().height;
    await new Promise((resolve) => setTimeout(resolve, 200));
    await screen.rerender(reveal(false));
    await expect.element(page.getByText(/Ready/)).toBeVisible();
    expect(region.element().getBoundingClientRect().height).toBe(height);
    await expect.element(region).not.toHaveAttribute('aria-busy');
    await expect.poll(said).toContain('Content loaded');
    await expect.poll(() => document.querySelector('[data-ghost]')).toBeNull();
  });

  it('keeps focus on the example button while it is unavailable', async () => {
    await render(<SkeletonBasic />);
    const button = page.getByRole('button', { name: 'Load again' });
    await expect.element(button, { timeout: 4000 }).not.toHaveAttribute('aria-disabled', 'true');
    await button.click();
    await expect.element(button).toHaveAttribute('aria-disabled', 'true');
    await expect.element(button).toHaveFocus();
  });
});
