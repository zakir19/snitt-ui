import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { ProgressCircle } from './progress-circle.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const circle = (slot: string) => document.querySelector<SVGElement>(`[data-slot=progress-circle-${slot}]`)!;
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';

describe('ProgressCircle', () => {
  it('is a named progress bar with a value', async () => {
    await render(<ProgressCircle value={40} aria-label="Upload" />);
    await expect.element(page.getByRole('progressbar', { name: 'Upload' })).toHaveAttribute('aria-valuenow', '40');
  });

  it('has a gap between two pieces that closes when done, and says so', async () => {
    const screen = await render(<ProgressCircle value={50} aria-label="Upload" />);
    expect(circle('indicator').style.strokeDasharray).toBe('45.5, 54.5');
    expect(circle('rest').style.strokeDasharray).toBe('45.5, 54.5');
    await screen.rerender(<ProgressCircle value={100} aria-label="Upload" />);
    expect(circle('indicator').style.strokeDasharray).toBe('100, 0');
    await expect.poll(said).toContain('Upload complete');
  });

  it('spins while the length is unknown', async () => {
    await render(<ProgressCircle aria-label="Upload" />);
    await expect.element(page.getByRole('progressbar', { name: 'Upload' })).not.toHaveAttribute('aria-valuenow');
    expect(document.querySelector('svg')!.getAnimations().length).toBeGreaterThan(0);
  });

  it('shows a small amount and is announced by aria-labelledby', async () => {
    const view = (value: number) => (
      <>
        <span id="circle-name">Price import</span>
        <ProgressCircle value={value} aria-labelledby="circle-name" />
      </>
    );
    const screen = await render(view(3));
    expect(circle('indicator').style.strokeDasharray).toBe('1, 99');
    await screen.rerender(view(100));
    await expect.poll(said).toContain('Price import complete');
  });

  it('says nothing in English of its own, and announces a new start after it was done', async () => {
    const screen = await render(<ProgressCircle aria-label="Upload" />);
    await expect.element(page.getByRole('progressbar', { name: 'Upload' })).not.toHaveAttribute('aria-valuetext');
    await screen.rerender(<ProgressCircle value={100} aria-label="Upload" />);
    await expect.poll(said).toContain('Upload complete');
    await screen.rerender(<ProgressCircle value={20} aria-label="Upload" />);
    await expect.poll(said).toContain('Upload started');
  });
});
