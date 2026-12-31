import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LoadingOverlay } from './loading-overlay.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const content = () => document.querySelector<HTMLElement>('[data-slot=loading-overlay-content]')!;
const overlay = (loading: boolean, delay = 50) => (
  <LoadingOverlay loading={loading} label="Updating orders" delay={delay} minDuration={100}>
    <button type="button">Refresh</button>
  </LoadingOverlay>
);
const chip = () => document.querySelector<HTMLElement>('[data-slot=loading-overlay-status]')!;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe('LoadingOverlay', () => {
  it('shows nothing for a quick refresh', async () => {
    const screen = await render(overlay(false, 300));
    await screen.rerender(overlay(true, 300));
    await sleep(60);
    await screen.rerender(overlay(false, 300));
    await sleep(400);
    expect(content().inert).toBe(false);
    expect(chip().checkVisibility({ visibilityProperty: true })).toBe(false);
  });

  it('makes the content inert, says what is loading, and gives focus back', async () => {
    const screen = await render(overlay(false));
    const button = page.getByRole('button', { name: 'Refresh' });
    (button.element() as HTMLElement).focus();
    const height = content().getBoundingClientRect().height;
    await screen.rerender(overlay(true));
    await expect.poll(() => content().inert).toBe(true);
    await expect.element(chip()).toBeVisible();
    await expect.element(chip()).toHaveTextContent('Updating orders');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('Updating orders');
    expect(document.activeElement?.getAttribute('data-slot')).toBe('loading-overlay-status');
    expect(content().offsetHeight).toBeCloseTo(height, 0);
    expect((await findViolations()).join('\n')).toBe('');
    await screen.rerender(overlay(false));
    await expect.poll(() => content().inert).toBe(false);
    await expect.element(button).toHaveFocus();
  });

  it('keeps focus in place when what had it was replaced', async () => {
    const view = (loading: boolean, id: string) => (
      <LoadingOverlay loading={loading} delay={0} minDuration={0}>
        <button key={id} type="button">
          Open order {id}
        </button>
      </LoadingOverlay>
    );
    const screen = await render(view(false, '1'));
    (page.getByRole('button').element() as HTMLElement).focus();
    await screen.rerender(view(true, '1'));
    await expect.poll(() => content().inert).toBe(true);
    await screen.rerender(view(false, '2'));
    await expect.poll(() => content().inert).toBe(false);
    await expect.poll(() => document.activeElement).toBe(content());
  });

  it('keeps its spinner while the chip fades, so the chip does not shrink', async () => {
    const screen = await render(overlay(false, 0));
    await screen.rerender(overlay(true, 0));
    await expect.element(chip()).toBeVisible();
    await settled();
    const width = chip().offsetWidth;
    await screen.rerender(overlay(false, 0));
    await expect.poll(() => chip().hasAttribute('data-shown')).toBe(false);
    expect(chip().offsetWidth).toBe(width);
    await expect.poll(() => chip().querySelector('[data-slot=spinner]')).toBeNull();
  });
});
