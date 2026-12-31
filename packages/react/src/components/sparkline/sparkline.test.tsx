import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Sparkline } from './sparkline.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const line = (root: Element) => root.querySelector('[data-slot=sparkline-line]')!.getAttribute('d')!;

describe('Sparkline', () => {
  it('is one image that says the trend', async () => {
    await render(<Sparkline label="Orders" data={[40, 30, 45]} />);
    await expect.element(page.getByRole('img', { name: 'Orders: up 13%, from 40 to 45, lowest 30, highest 45' })).toBeVisible();
  });

  it('says down, level and empty', async () => {
    const { rerender } = await render(<Sparkline label="A" data={[10, 5]} />);
    await expect.element(page.getByRole('img', { name: /down 50%/ })).toBeVisible();
    await rerender(<Sparkline label="A" data={[10, 5, 10]} />);
    await expect.element(page.getByRole('img', { name: /ends where it began, at 10/ })).toBeVisible();
    await rerender(<Sparkline label="A" data={[]} />);
    await expect.element(page.getByRole('img', { name: 'A: no data' })).toBeVisible();
  });

  it('breaks the line at a gap', async () => {
    const { container } = await render(<Sparkline label="A" data={[1, 2, null, 3, 4]} />);
    expect(container.querySelectorAll('[data-slot=sparkline-line]')).toHaveLength(2);
  });

  it('slides along when a point pushes another out, and lands on the new data', async () => {
    const { container, rerender } = await render(<Sparkline label="A" data={[1, 5, 2, 8, 3]} />);
    await rerender(<Sparkline label="A" data={[5, 2, 8, 3, 9]} />);
    // It starts one step along from where it will end up, with the leaving point still at the edge.
    expect(line(container)).toMatch(/^M0\.00,[\d.]+L25\.00,/);
    // Landed: the point that left is gone and the newest one is at the far edge.
    await expect.poll(() => line(container)).toMatch(/^M0\.00,[\d.]+L25\.00,.*L100\.00,0\.00$/);
    await expect.poll(() => line(container).match(/[ML]/g)).toHaveLength(5);
  });

  it('carries on from where it is when a new point arrives mid slide', async () => {
    const { container, rerender } = await render(<Sparkline label="A" data={[1, 5, 2, 8, 3]} />);
    await rerender(<Sparkline label="A" data={[5, 2, 8, 3, 9]} />);
    await rerender(<Sparkline label="A" data={[2, 8, 3, 9, 4]} />);
    // Both points that left are still drawn, two steps and no more than the first frame behind.
    expect(line(container).match(/[ML]/g)).toHaveLength(7);
    await expect.poll(() => line(container).match(/[ML]/g)).toHaveLength(5);
  });

  it('marks the newest bar', async () => {
    const { container } = await render(<Sparkline variant="bar" label="A" data={[1, 2, 0, null]} />);
    const bars = container.querySelectorAll('[data-slot=sparkline-bar]');
    expect(bars).toHaveLength(4);
    expect(bars[2]).toHaveAttribute('data-last');
  });

  it('copes with one point and a flat line', async () => {
    const { container, rerender } = await render(<Sparkline label="A" data={[7]} />);
    expect(line(container)).toBe('M50.00,50.00h0.01');
    await rerender(<Sparkline label="A" data={[7, 7, 7]} />);
    await expect.poll(() => line(container)).toBe('M0.00,50.00L50.00,50.00L100.00,50.00');
  });
});
