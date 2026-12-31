import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Meter, MeterLabel, MeterValue, type MeterThreshold } from './meter.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const levels: MeterThreshold[] = [
  { from: 95, tone: 'destructive', text: 'Full' },
  { from: 75, tone: 'warning', text: 'Almost full' },
];
const meter = (value: number) => (
  <Meter value={value} thresholds={levels}>
    <MeterLabel>Storage</MeterLabel>
    <MeterValue />
  </Meter>
);
const lit = () => document.querySelectorAll('[data-slot=meter-block][data-on]').length;

describe('Meter', () => {
  it('is a named meter and says its level in words', async () => {
    const screen = await render(meter(50));
    const node = page.getByRole('meter', { name: 'Storage' });
    await expect.element(node).toHaveAttribute('aria-valuenow', '50');
    expect(page.getByText('Almost full').query()).toBeNull();
    await screen.rerender(meter(80));
    await expect.element(page.getByText('Almost full')).toBeVisible();
    await expect.element(node).toHaveAttribute('aria-valuetext', '80%, Almost full');
    await screen.rerender(meter(99));
    await expect.element(node).toHaveAttribute('aria-valuetext', '99%, Full');
  });

  it('lights pieces in order, and at least one for any amount', async () => {
    const screen = await render(meter(0));
    expect(lit()).toBe(0);
    await screen.rerender(meter(1));
    expect(lit()).toBe(1);
    await screen.rerender(meter(50));
    expect(lit()).toBe(12);
    const delays = [...document.querySelectorAll<HTMLElement>('[data-slot=meter-block]')].map((block) =>
      Number.parseFloat(block.style.transitionDelay),
    );
    expect(delays[1]!).toBeLessThan(delays[11]!);
    expect(Math.max(...delays.slice(0, 12))).toBeLessThanOrEqual(300);
  });

  it('adds up named parts and lists them', async () => {
    await render(
      <Meter
        aria-label="Space"
        segments={[
          { id: 'a', label: 'Jackets', value: 30 },
          { id: 'b', label: 'Boots', value: 20 },
        ]}
      />,
    );
    await expect.element(page.getByRole('meter', { name: 'Space' })).toHaveAttribute('aria-valuenow', '50');
    await expect.element(page.getByRole('listitem').filter({ hasText: 'Boots' })).toBeVisible();
    expect(document.querySelectorAll('[data-slot=meter-segment]')).toHaveLength(2);
  });

  it('writes named parts as shares of the range, and says them in the value', async () => {
    await render(<Meter aria-label="Shelves" max={200} segments={[{ id: 'a', label: 'Jackets', value: 50 }]} />);
    await expect.element(page.getByRole('listitem')).toMatchTextContent('Jackets25%');
    await expect.element(page.getByRole('meter', { name: 'Shelves' })).toHaveAttribute('aria-valuetext', '25%, Jackets 25%');
  });

  it('rolls the number to the new amount', async () => {
    const screen = await render(meter(50));
    const ticker = () => document.querySelector('[data-slot=meter-value] [data-slot=number-ticker] > .sr-only');
    expect(ticker()?.textContent).toBe('50%');
    await screen.rerender(meter(80));
    await expect.poll(() => ticker()?.textContent).toBe('80%');
  });

  it('does not show nearly full as full', async () => {
    const screen = await render(meter(99));
    expect(lit()).toBe(23);
    await screen.rerender(meter(100));
    expect(lit()).toBe(24);
  });
});
