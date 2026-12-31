import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Progress, ProgressLabel, ProgressValue } from './progress.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent ?? '';
const part = (slot: string) => document.querySelector<HTMLElement>(`[data-slot=${slot}]`)!;

const bar = (value: number | null) => (
  <Progress value={value}>
    <ProgressLabel>Import</ProgressLabel>
    <ProgressValue />
  </Progress>
);

describe('Progress', () => {
  it('has a name, a value and value text', async () => {
    await render(bar(45));
    const progress = page.getByRole('progressbar', { name: 'Import' });
    await expect.element(progress).toHaveAttribute('aria-valuenow', '45');
    await expect.element(page.getByText('45%')).toBeVisible();
  });

  it('leaves out the value while the length is unknown', async () => {
    await render(bar(null));
    const progress = page.getByRole('progressbar', { name: 'Import' });
    await expect.element(progress).not.toHaveAttribute('aria-valuenow');
    await expect.poll(said).toContain('Import started');
  });

  it('announces the end, not the steps, and says nothing at load', async () => {
    // The live region outlives a test, so start from silence.
    const region = document.querySelector('[data-snitt-announcer=polite]');
    if (region) region.textContent = '';
    const screen = await render(bar(40));
    await screen.rerender(bar(60));
    expect(said()).not.toContain('Import');
    await screen.rerender(bar(100));
    await expect.poll(said).toContain('Import complete');
  });

  it('closes the cut when done', async () => {
    const screen = await render(bar(50));
    const clip = () => getComputedStyle(part('progress-indicator')).clipPath;
    await expect.poll(clip).toContain('50%');
    await screen.rerender(bar(100));
    expect(part('progress-indicator').hasAttribute('data-complete')).toBe(true);
    await expect.poll(clip).toMatch(/inset\(0(px)? 0(px|%)?/);
  });

  it('cuts into segments', async () => {
    await render(<Progress value={2} max={4} segments={4} aria-label="Steps" />);
    expect(document.querySelectorAll('[data-slot=progress-segment]')).toHaveLength(4);
  });

  it('does not jump when it finishes: the swell starts from the resting size', async () => {
    const screen = await render(bar(50));
    await screen.rerender(bar(100));
    const track = part('progress-track');
    await expect.poll(() => track.getAnimations().length).toBeGreaterThan(0);
    const [swell] = track.getAnimations();
    swell!.pause();
    swell!.currentTime = 0;
    expect(new DOMMatrix(getComputedStyle(track).transform).d).toBeCloseTo(1, 2);
  });

  it('is announced by the text aria-labelledby points at', async () => {
    const view = (value: number) => (
      <>
        <h2 id="progress-heading">Stock count</h2>
        <Progress value={value} aria-labelledby="progress-heading" />
      </>
    );
    const screen = await render(view(50));
    await screen.rerender(view(100));
    await expect.poll(said).toContain('Stock count complete');
  });

  it('says nothing in English of its own while the length is unknown', async () => {
    await render(bar(null));
    await expect.element(page.getByRole('progressbar', { name: 'Import' })).not.toHaveAttribute('aria-valuetext');
  });

  it('announces a new start after it was done', async () => {
    const screen = await render(bar(100));
    const region = document.querySelector('[data-snitt-announcer=polite]');
    if (region) region.textContent = '';
    await screen.rerender(bar(20));
    await expect.poll(said).toContain('Import started');
  });
});
