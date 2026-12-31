import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Toggle } from './toggle.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const pin = page.getByRole('button', { name: 'Pin' });

describe('Toggle', () => {
  it('turns on and off by pointer, Space and Enter', async () => {
    const onPressedChange = vi.fn();
    await render(<Toggle onPressedChange={(next) => onPressedChange(next)}>Pin</Toggle>);
    await expect.element(pin).toHaveAttribute('aria-pressed', 'false');
    await pin.click();
    await expect.element(pin).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard(' ');
    await expect.element(pin).toHaveAttribute('aria-pressed', 'false');
    await userEvent.keyboard('{Enter}');
    expect(onPressedChange.mock.calls).toEqual([[true], [false], [true]]);
  });

  it('stays where a controlled parent puts it', async () => {
    await render(<Toggle pressed={false}>Pin</Toggle>);
    await pin.click();
    await expect.element(pin).toHaveAttribute('aria-pressed', 'false');
  });

  it('comes loose when on', async () => {
    await render(<Toggle defaultPressed>Pin</Toggle>);
    await settled();
    expect(getComputedStyle(pin.element()).borderStartStartRadius).toBe('20px');
  });

  it('lays its ink exactly over itself, and leaves ::after to the touch target', async () => {
    await render(<Toggle defaultPressed>Pin</Toggle>);
    await settled();
    const button = pin.element().getBoundingClientRect();
    const ink = pin.element().querySelector('[data-slot="toggle-ink"]')!.getBoundingClientRect();
    expect([ink.x, ink.y, ink.width, ink.height]).toEqual([button.x, button.y, button.width, button.height]);
    expect(getComputedStyle(pin.element(), '::after').content).toBe('none');
  });

  // Watched with `pnpm film`. Computed transitions would follow the reduced motion that
  // another test file may be emulating on the same page, so this reads the classes.
  it('changes its ink and its label in one frame, so the label never fades into it', async () => {
    await render(<Toggle>Pin</Toggle>);
    await expect
      .element(pin)
      .toHaveClass(
        'motion-safe:data-pressed:[transition-property:background-color,border-color,--sn-instant,opacity,border-radius,translate,scale]',
      );
  });

  // The look itself is checked with `pnpm shot --forced`: emulating forced colours
  // here would leak into the test files that share the page.
  it('keeps the soft label readable in forced colours', async () => {
    await render(
      <Toggle variant="primary" defaultPressed>
        Pin
      </Toggle>,
    );
    await expect.element(pin).toHaveClass('forced-colors:data-pressed:text-[HighlightText]');
  });

  it('does nothing while disabled', async () => {
    const onPressedChange = vi.fn();
    await render(
      <Toggle disabled onPressedChange={onPressedChange}>
        Pin
      </Toggle>,
    );
    await expect.element(pin).toBeDisabled();
    (pin.element() as HTMLButtonElement).click();
    expect(onPressedChange).not.toHaveBeenCalled();
  });
});
