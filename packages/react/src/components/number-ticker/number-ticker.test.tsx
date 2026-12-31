import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-react';
import { settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { NumberTicker } from './number-ticker.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const spoken = (root: Element) => root.querySelector('.sr-only')?.textContent;
const shown = (root: Element) =>
  [...root.querySelectorAll('[aria-hidden] [data-slot=swap]')]
    .filter((swap) => !swap.closest('[data-ghost]'))
    .map((swap) => swap.firstElementChild?.textContent)
    .join('');

describe('NumberTicker', () => {
  it('formats for the locale, and says the whole number once', async () => {
    const { container } = await render(
      <LocaleProvider locale="sv-SE">
        <NumberTicker value={12480} />
      </LocaleProvider>,
    );
    expect(spoken(container)).toBe('12\u00A0480');
    expect(shown(container)).toBe('12\u00A0480');
  });

  it('rolls only the digits that changed', async () => {
    const { container, rerender } = await render(<NumberTicker value={128} />);
    await rerender(<NumberTicker value={129} />);
    expect(container.querySelectorAll('[data-ghost]')).toHaveLength(1);
    await settled();
    expect(shown(container)).toBe('129');
  });

  it('keeps the units in place when a digit is added or removed', async () => {
    const { container, rerender } = await render(<NumberTicker value={99} />);
    await rerender(<NumberTicker value={100} />);
    await settled();
    expect(shown(container)).toBe('100');
    await rerender(<NumberTicker value={7} />);
    await settled();
    await expect.poll(() => shown(container)).toBe('7');
    expect(spoken(container)).toBe('7');
  });

  it('takes what follows along instead of drawing over it', async () => {
    const line = (value: number) => (
      <p style={{ font: '16px monospace' }}>
        <NumberTicker value={value} /> <span data-testid="word">products</span>
      </p>
    );
    const { container, rerender } = await render(line(1400));
    const word = container.querySelector('[data-testid=word]')!;
    const before = word.getBoundingClientRect().left;
    await rerender(line(4));
    // The first frame is where it was, and the last one is three digits closer.
    expect(Math.abs(word.getBoundingClientRect().left - before)).toBeLessThan(2);
    await settled();
    expect(word.getBoundingClientRect().left).toBeLessThan(before - 20);
  });

  it('keeps the units still in a column that is aligned to the end', async () => {
    const total = (value: number) => (
      <p style={{ width: 200, textAlign: 'end' }}>
        <NumberTicker value={value} />
      </p>
    );
    const { container, rerender } = await render(total(1400));
    const units = (): number => [...container.querySelectorAll('[dir=ltr] > span:not([data-ghost])')].at(-1)!.getBoundingClientRect().right;
    const before = units();
    await rerender(total(40));
    expect(Math.abs(units() - before)).toBeLessThan(1);
    await rerender(total(12400));
    expect(Math.abs(units() - before)).toBeLessThan(1);
  });

  it('leaves the currency where it is and keeps the room it needs', async () => {
    const price = (value: number) => <NumberTicker value={value} format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }} />;
    const { container, rerender } = await render(price(11241));
    const box = container.querySelector<HTMLElement>('[dir=ltr]')!;
    const currency = box.firstElementChild!;
    await rerender(price(9992));
    expect(currency.isConnected).toBe(true);
    expect(currency.querySelector('[data-ghost]')).toBeNull();
    // Where the width is going is what the number needs, so nothing jumps when it arrives.
    const goal = box.getAnimations().map((animation) => (animation.effect as KeyframeEffect).getKeyframes().at(-1)!.width as string);
    await settled();
    expect(Math.abs(parseFloat(goal[0]!) - parseFloat(getComputedStyle(box).width))).toBeLessThan(0.5);
  });

  it('counts from the decimal point', async () => {
    const { container, rerender } = await render(<NumberTicker value={9.5} />);
    const tenths = [...container.querySelectorAll('[dir=ltr] > span')].at(-1)!;
    await rerender(<NumberTicker value={10.53} />);
    expect(tenths.isConnected).toBe(true);
    expect(tenths.querySelector('[data-ghost]')).toBeNull();
    await settled();
    expect(shown(container)).toBe('10.53');
  });

  it('shows a value that is not a number without rendering for ever', async () => {
    const { container, rerender } = await render(<NumberTicker value={Number.NaN} />);
    expect(spoken(container)).toBe('NaN');
    await rerender(<NumberTicker value={4} />);
    await settled();
    await expect.poll(() => shown(container)).toBe('4');
  });

  it('keeps words and currencies whole, so joined letters stay joined', async () => {
    const { container } = await render(
      <LocaleProvider locale="ar-EG">
        <NumberTicker value={1200} format={{ notation: 'compact', compactDisplay: 'long' }} />
      </LocaleProvider>,
    );
    const word = new Intl.NumberFormat('ar-EG', { notation: 'compact', compactDisplay: 'long' })
      .formatToParts(1200)
      .find((part) => part.type === 'compact')!.value;
    const boxes = [...container.querySelectorAll('[aria-hidden] [data-slot=swap]')];
    expect(boxes.some((box) => box.textContent?.includes(word))).toBe(true);
  });
});
