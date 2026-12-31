import { describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Gauge, type GaugeThreshold } from './gauge.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const levels: GaugeThreshold[] = [
  { from: 50, label: 'Good', tone: 'success' },
  { from: 0, label: 'Low', tone: 'destructive' },
];

const meter = () => page.getByRole('meter', { name: 'Score' });
const needle = () => document.querySelector<SVGGElement>('[data-slot="gauge-needle"]')!;

describe('Gauge', () => {
  it('is a meter that says the reading and its level', async () => {
    await render(<Gauge label="Score" value={72} thresholds={levels} />);
    await expect.element(meter()).toHaveAttribute('aria-valuenow', '72');
    await expect.element(meter()).toHaveAttribute('aria-valuetext', '72, Good');
  });

  it('turns the needle with the reading and announces a new level', async () => {
    const screen = await render(<Gauge label="Score" value={50} thresholds={levels} />);
    await settled();
    expect(getComputedStyle(needle()).rotate).toBe('0deg');
    await screen.rerender(<Gauge label="Score" value={100} thresholds={levels} />);
    await settled();
    expect(getComputedStyle(needle()).rotate).toBe('120deg');
    await screen.rerender(<Gauge label="Score" value={10} thresholds={levels} />);
    await expect.poll(() => document.querySelector('[data-snitt-announcer="polite"]')?.textContent).toContain('Score: Low');
  });

  it('keeps the needle on the dial when the reading is outside it', async () => {
    await render(<Gauge label="Score" value={180} />);
    await expect.element(meter()).toHaveAttribute('aria-valuenow', '100');
    await expect.element(meter()).toHaveAttribute('aria-valuetext', '180');
    await settled();
    expect(getComputedStyle(needle()).rotate).toBe('120deg');
  });

  it('is not a meter without a reading, and says so', async () => {
    await render(<Gauge label="Score" value={null} />);
    await expect.element(page.getByRole('group', { name: 'Score' })).toMatchTextContent('No reading');
    expect(page.getByRole('meter').elements()).toHaveLength(0);
  });

  it('jumps with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      const screen = await render(<Gauge label="Score" value={0} />);
      await screen.rerender(<Gauge label="Score" value={100} />);
      expect(getComputedStyle(needle()).rotate).toBe('120deg');
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});
