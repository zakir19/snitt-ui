import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Assumptions, AssumptionsList, AssumptionsUpdate, AssumptionText, type AssumptionsProps } from './assumptions.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items = [
  { id: 'vat', label: 'VAT', options: [{ value: 'in', label: 'VAT included' }, { value: 'out', label: 'Without VAT' }] },
  { id: 'place', label: 'Delivery', options: [{ value: 'umea', label: 'To Umeå' }, { value: 'oslo', label: 'To Oslo' }] },
];
const start = { vat: 'in', place: 'umea' };
const example = (props: Partial<AssumptionsProps> = {}) => (
  <Assumptions items={items} defaultValue={start} {...props}>
    <AssumptionsList />
    <p>
      It costs <AssumptionText uses="vat">1 295 kr</AssumptionText>, comes on <AssumptionText uses="place">Thursday</AssumptionText> and is <AssumptionText uses={['vat', 'place']}>duty free</AssumptionText>.
    </p>
    <AssumptionsUpdate />
  </Assumptions>
);
const choice = (name: string) => page.getByRole('combobox', { name });
const marked = (state: string): string[] => [...document.querySelectorAll(`[data-slot="assumption-text"][data-${state}]`)].map((node) => node.firstChild?.textContent ?? '');
const pick = async (name: string, option: string): Promise<void> => {
  await choice(name).click();
  await page.getByRole('option', { name: option }).click();
};

describe('Assumptions', () => {
  it('marks what hangs on an assumption, by pointer and by keyboard', async () => {
    await render(example());
    await choice('VAT').hover();
    await expect.poll(() => marked('linked')).toEqual(['1 295 kr', 'duty free']);
    await choice('Delivery').hover();
    await expect.poll(() => marked('linked')).toEqual(['Thursday', 'duty free']);
    await userEvent.unhover(choice('Delivery'));
    await expect.poll(() => marked('linked')).toEqual([]);
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => marked('linked')).toEqual(['1 295 kr', 'duty free']);
  });

  it('puts only those parts out of date, and undo puts them right', async () => {
    const onValueChange = vi.fn();
    await render(example({ onValueChange }));
    await pick('VAT', 'Without VAT');
    expect(onValueChange).toHaveBeenCalledWith({ vat: 'out', place: 'umea' });
    await expect.poll(() => marked('stale')).toEqual(['1 295 kr', 'duty free']);
    expect(document.querySelector('[data-stale] .sr-only')?.textContent).toContain('(out of date)');
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect.poll(() => marked('stale')).toEqual([]);
    expect(onValueChange).toHaveBeenLastCalledWith(start);
    // The buttons are gone. Focus stays where they were.
    await expect.poll(() => document.activeElement?.getAttribute('data-slot')).toBe('assumptions-update');
  });

  it('writes them again, waits, and says when it is right', async () => {
    let done: () => void = () => undefined;
    const onUpdate = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    await render(example({ onUpdate }));
    await pick('Delivery', 'To Oslo');
    await page.getByRole('button', { name: 'Write them again' }).click();
    expect(onUpdate.mock.calls).toEqual([[{ vat: 'in', place: 'oslo' }, ['place']]]);
    await expect.poll(() => document.querySelectorAll('[data-slot="assumption-text"][aria-busy]').length).toBe(2);
    done();
    await expect.poll(() => marked('stale')).toEqual([]);
    await expect.element(page.getByText('The answer is up to date.', { exact: true })).toBeInTheDocument();
  });

  it('is still out of date when someone changed their mind meanwhile', async () => {
    let done: () => void = () => undefined;
    await render(example({ onUpdate: () => new Promise<void>((resolve) => (done = resolve)) }));
    await pick('Delivery', 'To Oslo');
    await page.getByRole('button', { name: 'Write them again' }).click();
    await pick('VAT', 'Without VAT');
    done();
    await expect.poll(() => marked('stale')).toEqual(['1 295 kr', 'duty free']);
  });

  it('says so when writing fails, and can be tried again', async () => {
    const onUpdate = vi.fn().mockRejectedValueOnce(new Error('No answer')).mockResolvedValueOnce(undefined);
    await render(example({ onUpdate }));
    await pick('VAT', 'Without VAT');
    await page.getByRole('button', { name: 'Write them again' }).click();
    await expect.poll(() => document.querySelector('[data-slot="assumptions-update"]')?.textContent).toContain('That did not work');
    await page.getByRole('button', { name: 'Write them again' }).click();
    await expect.poll(() => marked('stale')).toEqual([]);
  });

  it('follows a parent that keeps both the assumptions and the answer', async () => {
    const { rerender } = await render(example({ value: { vat: 'out', place: 'umea' }, answered: start }));
    expect(marked('stale')).toEqual(['1 295 kr', 'duty free']);
    await rerender(example({ value: { vat: 'out', place: 'umea' }, answered: { vat: 'out', place: 'umea' } }));
    expect(marked('stale')).toEqual([]);
  });
});
