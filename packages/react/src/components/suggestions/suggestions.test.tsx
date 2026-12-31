import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Suggestion, Suggestions } from './suggestions.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Suggestions', () => {
  it('hands over its words by click, Enter and Space', async () => {
    const onSelect = vi.fn();
    await render(
      <Suggestions>
        <Suggestion suggestion="Which orders are late?" onSelect={onSelect}>
          Late orders
        </Suggestion>
      </Suggestions>,
    );
    await expect.element(page.getByRole('group', { name: 'Suggestions' })).toBeVisible();
    await page.getByRole('button', { name: 'Late orders' }).click();
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard(' ');
    expect(onSelect).toHaveBeenCalledTimes(3);
    expect(onSelect).toHaveBeenLastCalledWith('Which orders are late?');
    await expect.poll(() => document.querySelector('[data-ghost]')).toBeNull();
  });

  it('can be disabled', async () => {
    const onSelect = vi.fn();
    await render(<Suggestion suggestion="No" disabled onSelect={onSelect} />);
    await page.getByRole('button', { name: 'No' }).click({ force: true });
    expect(onSelect).not.toHaveBeenCalled();
  });
});

describe('Suggestions as a block on a right to left page', () => {
  it('lines the words up with the page, whichever way they run', async () => {
    await render(
      <div dir="rtl" style={{ width: 240 }}>
        <Suggestions orientation="vertical">
          <Suggestion suggestion="Which orders will miss their delivery date this week?" />
        </Suggestions>
      </div>,
    );
    const words = document.querySelector('[data-slot=suggestion] bdi') as HTMLElement;
    expect(getComputedStyle(words).textAlign).toBe('right');
  });
});
