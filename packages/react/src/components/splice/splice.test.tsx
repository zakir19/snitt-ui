import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Splice, type SpliceAnswer, type SpliceProps } from './splice.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const answers: SpliceAnswer[] = [
  { id: 'a', name: 'Draft A', pieces: [{ id: 'a1', text: 'Dear Noor', part: 'greeting' }, { id: 'a2', text: 'We are sorry', part: 'body' }] },
  { id: 'b', name: 'Draft B', pieces: [{ id: 'b1', text: 'Hi Noor', part: 'greeting' }, { id: 'b2', text: 'Our mistake', part: 'body' }] },
];
const example = (props: Partial<SpliceProps> = {}) => (
  <div style={{ width: 760 }}>
    <Splice answers={answers} {...props} />
  </div>
);
const result = (): (string | undefined)[] => [...document.querySelectorAll('[data-splice^="out "]:not([data-ghost]) p:first-child')].map((node) => node.textContent ?? undefined);
const piece = (name: string) => page.getByRole('button', { name, exact: true });

describe('Splice', () => {
  it('takes a piece, replaces it with the same part and gives it back', async () => {
    const onValueChange = vi.fn();
    await render(example({ onValueChange }));
    await expect.element(page.getByText('Take the pieces you want. They join here.')).toBeVisible();
    await piece('We are sorry').click();
    await piece('Dear Noor').click();
    // The greeting goes first, whenever it is taken.
    await expect.poll(result).toEqual(['Dear Noor', 'We are sorry']);
    await expect.element(piece('Dear Noor')).toHaveAttribute('aria-pressed', 'true');
    await piece('Hi Noor').click();
    await expect.poll(result).toEqual(['Hi Noor', 'We are sorry']);
    await expect.element(piece('Dear Noor')).toHaveAttribute('aria-pressed', 'false');
    await piece('Hi Noor').click();
    expect(onValueChange.mock.calls.map(([value]) => value as string[])).toEqual([['a2'], ['a1', 'a2'], ['b1', 'a2'], ['a2']]);
    await expect.element(page.getByText('Given back. Your answer has 1 piece', { exact: true })).toBeInTheDocument();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('takes a whole answer', async () => {
    await render(example({ defaultValue: ['a1'] }));
    await page.getByRole('button', { name: 'Take all of Draft B' }).click();
    await expect.poll(result).toEqual(['Hi Noor', 'Our mistake']);
  });

  it('keeps focus in your answer when a piece is given back there', async () => {
    await render(example({ defaultValue: ['a1', 'b2'] }));
    await page.getByRole('button', { name: 'Give back piece 1' }).click();
    await expect.element(page.getByRole('button', { name: 'Give back piece 1' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    // The last one goes home, and focus with it.
    await expect.element(piece('Our mistake')).toHaveFocus();
    expect(result()).toEqual([]);
  });

  it('puts your answer in another order with the keyboard', async () => {
    const onValueChange = vi.fn();
    await render(example({ defaultValue: ['a1', 'b2'], onValueChange }));
    page.getByRole('button', { name: 'Reorder Piece 1 from Draft A' }).element().focus();
    await userEvent.keyboard('{ }{ArrowDown}{ }');
    await expect.poll(result).toEqual(['Our mistake', 'Dear Noor']);
    expect(onValueChange).toHaveBeenLastCalledWith(['b2', 'a1']);
  });

  it('starts a taken piece where it was', async () => {
    await render(example());
    const from = piece('Hi Noor').element().getBoundingClientRect();
    (piece('Hi Noor').element() as HTMLElement).click();
    await expect.poll(() => document.querySelector('[data-splice="out b1"]')).not.toBeNull();
    const row = document.querySelector<HTMLElement>('[data-splice="out b1"]')!;
    const flight = row.getAnimations().find((animation) => (animation.effect as KeyframeEffect).getKeyframes().some((frame) => 'translate' in frame))!;
    flight.pause();
    flight.currentTime = 0;
    expect(row.getBoundingClientRect().left).toBeCloseTo(from.left, 0);
    expect(row.getBoundingClientRect().top).toBeCloseTo(from.top, 0);
    flight.play();
    await settled();
  });

  it('shows one answer at a time where there is no room for two', async () => {
    await render(
      <div style={{ width: 320 }}>
        <Splice answers={answers} />
      </div>,
    );
    await expect.element(piece('Dear Noor')).toBeVisible();
    await expect.element(piece('Hi Noor')).not.toBeInTheDocument();
    await page.getByRole('radio', { name: 'Draft B' }).click();
    await piece('Hi Noor').click();
    await expect.poll(result).toEqual(['Hi Noor']);
  });

  it('shows what a controlling parent says', async () => {
    const onValueChange = vi.fn();
    await render(example({ value: ['a1'], onValueChange }));
    await piece('Our mistake').click();
    expect(onValueChange).toHaveBeenCalledWith(['a1', 'b2']);
    expect(result()).toEqual(['Dear Noor']);
  });
});
