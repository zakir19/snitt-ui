import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { ToggleGroup, ToggleGroupItem } from './toggle-group.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const option = (name: string) => page.getByRole('button', { name });

describe('ToggleGroup', () => {
  it('keeps one option on, and lets it be turned off', async () => {
    const onValueChange = vi.fn();
    await render(
      <ToggleGroup defaultValue={['day']} onValueChange={(value) => onValueChange(value)} aria-label="Period">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
      </ToggleGroup>,
    );
    await option('Week').click();
    await expect.element(option('Week')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(option('Day')).toHaveAttribute('aria-pressed', 'false');
    await option('Week').click();
    expect(onValueChange.mock.calls).toEqual([[['week']], [[]]]);
  });

  it('is one tab stop, and arrow keys follow the reading direction', async () => {
    await render(
      <>
        <ToggleGroup aria-label="Period">
          <ToggleGroupItem value="day">Day</ToggleGroupItem>
          <ToggleGroupItem value="week">Week</ToggleGroupItem>
        </ToggleGroup>
        <button type="button">After</button>
      </>,
    );
    await userEvent.tab();
    await expect.element(option('Day')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(option('Week')).toHaveFocus();
    await userEvent.tab();
    await expect.element(option('After')).toHaveFocus();
  });

  it('shows the state in shape, not only in colour', async () => {
    await render(
      <ToggleGroup defaultValue={['b']} aria-label="Period">
        <ToggleGroupItem value="a">A</ToggleGroupItem>
        <ToggleGroupItem value="b">B</ToggleGroupItem>
        <ToggleGroupItem value="c">C</ToggleGroupItem>
      </ToggleGroup>,
    );
    await settled();
    const corner = (name: string) => getComputedStyle(option(name).element()).borderStartStartRadius;
    expect(corner('A')).toBe('10px');
    expect(corner('B')).toBe('20px');
    expect(corner('C')).toBe('3px');
  });

  it('goes to the ends with Home and End, and turns on with Enter', async () => {
    await render(
      <ToggleGroup aria-label="Period">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await expect.element(option('Month')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(option('Month')).toHaveAttribute('aria-pressed', 'true');
    await userEvent.keyboard('{Home}');
    await expect.element(option('Day')).toHaveFocus();
  });

  it('cuts long words short instead of writing over the next option', async () => {
    await render(
      <div style={{ width: 240 }}>
        <ToggleGroup aria-label="Delivery">
          <ToggleGroupItem value="a">Home delivery by courier</ToggleGroupItem>
          <ToggleGroupItem value="b">Collect in the Uppsala shop</ToggleGroupItem>
        </ToggleGroup>
      </div>,
    );
    for (const name of ['Home delivery by courier', 'Collect in the Uppsala shop']) {
      const item = option(name).element();
      const words = item.firstElementChild ?? item.firstChild!;
      const range = document.createRange();
      range.selectNodeContents(words);
      const text = words instanceof Element ? words.getBoundingClientRect() : range.getBoundingClientRect();
      expect(text.right).toBeLessThanOrEqual(item.getBoundingClientRect().right + 0.5);
      expect(text.left).toBeGreaterThanOrEqual(item.getBoundingClientRect().left - 0.5);
    }
  });

  // The look itself is checked with `pnpm shot --forced`: emulating forced colours
  // here would leak into the test files that share the page.
  it('keeps a soft option readable in forced colours', async () => {
    await render(
      <ToggleGroup defaultValue={['b']} aria-label="Style">
        <ToggleGroupItem value="b">Bold</ToggleGroupItem>
      </ToggleGroup>,
    );
    await expect.element(option('Bold')).toHaveClass('forced-colors:data-pressed:text-[HighlightText]');
  });
});

describe('ToggleGroup with a chosen option further along', () => {
  it('is tabbed into on the chosen option', async () => {
    await render(
      <ToggleGroup defaultValue={['month']} aria-label="Period">
        <ToggleGroupItem value="day">Day</ToggleGroupItem>
        <ToggleGroupItem value="week">Week</ToggleGroupItem>
        <ToggleGroupItem value="month">Month</ToggleGroupItem>
      </ToggleGroup>,
    );
    await userEvent.tab();
    await expect.element(option('Month')).toHaveFocus();
  });
});
