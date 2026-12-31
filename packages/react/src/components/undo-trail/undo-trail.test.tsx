import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { UndoTrail, type UndoEntry, type UndoTrailProps } from './undo-trail.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const entries: UndoEntry[] = [
  { id: 'publish', title: 'Published the page', needs: ['text'] },
  { id: 'price', title: 'Lowered a price' },
  { id: 'text', title: 'Wrote the text', needs: ['page'] },
  { id: 'page', title: 'Created a page' },
];
const example = (props: Partial<UndoTrailProps> = {}) => <UndoTrail aria-label="Done" entries={entries} {...props} />;
const button = (name: string) => page.getByRole('button', { name });
const states = (): (string | undefined)[] => [...document.querySelectorAll<HTMLElement>('[data-slot="undo-trail-entry"]')].map((row) => row.dataset.state);

describe('UndoTrail', () => {
  // The pointer stays where the last test clicked, and would rest on a row of the next one.
  beforeEach(() => userEvent.hover(document.documentElement, { position: { x: 1000, y: 740 } }));

  it('shows what would go along, by pointer and by keyboard', async () => {
    await render(example());
    await button('Take back 3: Published the page, Wrote the text, and Created a page').hover();
    await expect.poll(states).toEqual(['going', 'done', 'going', 'going']);
    await button('Take back: Lowered a price').hover();
    await expect.poll(states).toEqual(['done', 'going', 'done', 'done']);
    await userEvent.keyboard('{Tab}');
    await expect.poll(states).toEqual(['going', 'done', 'done', 'done']);
  });

  it('takes back a step with what was built on it, and puts it back with what it needs', async () => {
    const onUndo = vi.fn();
    const onRedo = vi.fn();
    const onUndoneChange = vi.fn();
    await render(example({ onUndo, onRedo, onUndoneChange }));
    await button('Take back 2: Published the page and Wrote the text').click();
    expect(onUndo.mock.calls).toEqual([[['publish', 'text']]]);
    expect(onUndoneChange).toHaveBeenLastCalledWith(['publish', 'text']);
    await expect.poll(states).toEqual(['undone', 'done', 'undone', 'done']);
    await expect.element(page.getByText('Taken back: Published the page and Wrote the text', { exact: true })).toBeInTheDocument();
    // The same button is now the way back, so focus is not lost.
    await expect.element(button('Put back: Wrote the text')).toHaveFocus();
    await button('Put back 2: Wrote the text and Published the page').click();
    expect(onRedo.mock.calls).toEqual([[['text', 'publish']]]);
    await expect.poll(states).toEqual(['done', 'done', 'done', 'done']);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('offers no way back without onRedo', async () => {
    await render(example({ onUndo: () => undefined }));
    await button('Take back: Lowered a price').click();
    await expect.poll(states).toEqual(['done', 'undone', 'done', 'done']);
    await expect.element(button('Put back')).not.toBeInTheDocument();
  });

  it('waits for a promise, and stays when it fails', async () => {
    let answer: { resolve: () => void; reject: (error: Error) => void } | undefined;
    const onUndo = vi.fn(() => new Promise<void>((resolve, reject) => (answer = { resolve, reject })));
    await render(example({ onUndo }));
    const lower = button('Take back: Lowered a price');
    await lower.click();
    await expect.element(lower).toHaveAttribute('aria-busy', 'true');
    // Nothing else can start meanwhile.
    (document.querySelector('[data-slot="undo-trail-entry"] button') as HTMLElement).click();
    expect(onUndo).toHaveBeenCalledTimes(1);
    answer!.reject(new Error('No answer'));
    await expect.element(page.getByText('That did not work. Try again.').first()).toBeVisible();
    await lower.click();
    answer!.resolve();
    await expect.element(button('Take back: Lowered a price')).not.toBeInTheDocument();
    expect(page.getByText('That did not work. Try again.').elements().filter((node) => node.closest('ol'))).toHaveLength(0);
  });

  it('holds what a final step was built on, and says which', async () => {
    await render(example({ entries: entries.map((entry) => (entry.id === 'publish' ? { ...entry, until: false, reason: 'Customers have seen it' } : entry)) }));
    await expect.poll(states).toEqual(['final', 'done', 'final', 'final']);
    await expect.element(page.getByText('Customers have seen it.')).toBeVisible();
    await expect.element(page.getByText('“Published the page” was built on it and cannot be taken back.').first()).toBeVisible();
    expect(page.getByRole('button').elements()).toHaveLength(1);
  });

  it('counts down and closes when the time is up', async () => {
    const until = new Date(Date.now() + 2200).toISOString();
    await render(example({ entries: [{ id: 'email', title: 'Sent the email', until }] }));
    await expect.element(page.getByText(/\d sec left/)).toBeVisible();
    await expect.element(page.getByText('Too late to take back.'), { timeout: 5000 }).toBeVisible();
    expect(page.getByRole('button').elements()).toHaveLength(0);
  });

  it('shows what a controlling parent says', async () => {
    const onUndoneChange = vi.fn();
    await render(example({ undone: ['price'], onUndoneChange }));
    expect(states()).toEqual(['done', 'undone', 'done', 'done']);
    await button('Put back: Lowered a price').click();
    expect(onUndoneChange).toHaveBeenCalledWith([]);
    expect(states()[1]).toBe('undone');
  });
});
