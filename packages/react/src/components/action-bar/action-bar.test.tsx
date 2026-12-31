import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ActionBar, ActionBarButton, ActionBarCount } from './action-bar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const region = () => document.querySelector('[data-slot="action-bar"]');
const clear = page.getByRole('button', { name: 'Clear selection' });

function Rows({ onClear }: { onClear?: () => void }) {
  const [count, setCount] = useState(0);
  return (
    <div>
      <button type="button" onClick={() => setCount((value) => value + 1)}>
        Select
      </button>
      <input aria-label="Search" />
      <ActionBar
        count={count}
        onClear={() => {
          onClear?.();
          setCount(0);
        }}
      >
        <ActionBarCount />
        <ActionBarButton>Export</ActionBarButton>
      </ActionBar>
    </div>
  );
}

const select = page.getByRole('button', { name: 'Select' });

describe('ActionBar', () => {
  it('appears with a selection without taking focus, and says how many', async () => {
    await render(<Rows />);
    expect(region()).toBeNull();
    await select.click();
    await select.click();
    await expect.element(page.getByRole('region', { name: 'Actions for selected items' })).toBeInTheDocument();
    await expect.element(select).toHaveFocus();
    expect(region()!.querySelector('[data-slot="action-bar-count"]')!.textContent).toContain('2');
    expect(document.querySelector('[data-snitt-announcer="polite"]')!.textContent).toContain('2 selected');
    expect(document.documentElement.style.scrollPaddingBottom).not.toBe('');
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      expect((await findViolations()).join('\n')).toBe('');
    }
    document.documentElement.className = '';
  });

  it('clears by button, leaves, and gives focus back', async () => {
    await render(<Rows />);
    await select.click();
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(clear).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(region).toBeNull();
    await expect.element(page.getByRole('textbox', { name: 'Search' })).toHaveFocus();
    expect(document.documentElement.style.scrollPaddingBottom).toBe('');
  });

  it('clears with Escape, but not while typing', async () => {
    const onClear = vi.fn();
    await render(<Rows onClear={onClear} />);
    await select.click();
    await page.getByRole('textbox', { name: 'Search' }).click();
    await userEvent.keyboard('{Escape}');
    expect(onClear).not.toHaveBeenCalled();
    await select.click();
    await userEvent.keyboard('{Escape}');
    expect(onClear).toHaveBeenCalledTimes(1);
    await expect.poll(region).toBeNull();
  });

  it('comes back when something is selected again while it is leaving', async () => {
    await render(<Rows />);
    await select.click();
    await settled();
    await clear.click();
    await select.click();
    await settled();
    await expect.element(clear).toBeVisible();
    expect(region()!.getAttribute('data-state')).toBe('open');
  });

  it('turns around from where it is when selected again on the way out', async () => {
    const bar = (count: number) => (
      <ActionBar count={count}>
        <ActionBarCount />
      </ActionBar>
    );
    const screen = await render(bar(1));
    await settled();
    await screen.rerender(bar(0));
    const block = document.querySelector<HTMLElement>('[data-slot=action-bar-block]')!;
    const [exit] = block.getAnimations();
    exit!.pause();
    exit!.currentTime = 80;
    const left = getComputedStyle(block).translate;
    await screen.rerender(bar(1));
    const [back] = block.getAnimations();
    back!.pause();
    back!.currentTime = 0;
    expect(left).not.toBe('none');
    expect(getComputedStyle(block).translate).toBe(left);
    // The pieces do not drop out and rise a second time.
    expect([...block.querySelectorAll('[data-piece]')].flatMap((piece) => piece.getAnimations())).toHaveLength(0);
  });

  it('keeps and gives back room when two bars are on the page', async () => {
    const bars = (first: number, second: number) => (
      <>
        <ActionBar count={first}>
          <ActionBarCount />
        </ActionBar>
        <ActionBar count={second}>
          <ActionBarCount />
        </ActionBar>
      </>
    );
    const root = document.documentElement;
    const screen = await render(bars(1, 0));
    await screen.rerender(bars(1, 1));
    await screen.rerender(bars(0, 1));
    await expect.poll(() => root.style.scrollPaddingBottom).not.toBe('');
    await screen.rerender(bars(0, 0));
    await expect.poll(() => root.style.scrollPaddingBottom).toBe('');
  });
});
