import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { TransferList, type TransferItem } from './transfer-list.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items: TransferItem[] = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
  { value: 'c', label: 'Gamma', disabled: true },
  { value: 'd', label: 'Delta' },
];

const list = (name: string) => page.getByRole('listbox', { name, exact: true });
const rows = (name: string) =>
  [...(list(name).element() as HTMLElement).querySelectorAll('[role="option"]')].map((row) => row.textContent);
const button = (name: string) => page.getByRole('button', { name, exact: true });
const base = { items, sourceTitle: 'All', targetTitle: 'Picked' };

describe('TransferList', () => {
  it('moves the chosen rows across and back', async () => {
    const onValueChange = vi.fn();
    await render(<TransferList {...base} onValueChange={onValueChange} />);
    await expect.element(button('Move chosen to Picked')).toHaveAttribute('aria-disabled', 'true');
    await page.getByRole('option', { name: 'Beta' }).click();
    await page.getByRole('option', { name: 'Delta' }).click();
    await button('Move chosen to Picked').click();
    expect(onValueChange).toHaveBeenLastCalledWith(['b', 'd']);
    await expect.poll(() => rows('Picked')).toEqual(['Beta', 'Delta']);
    expect(rows('All')).toEqual(['Alpha', 'Gamma']);
    await expect.element(button('Move chosen to Picked')).toHaveFocus();
    await page.getByRole('option', { name: 'Delta' }).click();
    await button('Move chosen to All').click();
    await expect.poll(() => rows('Picked')).toEqual(['Beta']);
  });

  it('moves all that can move, and leaves disabled rows', async () => {
    await render(<TransferList {...base} />);
    await button('Move all to Picked').click();
    await expect.poll(() => rows('All')).toEqual(['Gamma']);
    expect(rows('Picked')).toEqual(['Alpha', 'Beta', 'Delta']);
    await button('Move all to All').click();
    await expect.poll(() => rows('Picked')).toEqual([]);
    await expect.element(page.getByText('Nothing here')).toBeVisible();
  });

  it('moves only what the search shows', async () => {
    await render(<TransferList {...base} />);
    await page.getByRole('searchbox', { name: 'Search All' }).fill('ta');
    await expect.poll(() => rows('All')).toEqual(['Beta', 'Delta']);
    await button('Move all to Picked').click();
    await expect.poll(() => rows('Picked')).toEqual(['Beta', 'Delta']);
    await expect.element(page.getByText('No matches')).toBeVisible();
  });

  it('moves with the keyboard and keeps focus in the list', async () => {
    await render(<TransferList {...base} searchable={false} />);
    await userEvent.tab();
    await expect.element(page.getByRole('option', { name: 'Alpha' })).toHaveFocus();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    await expect.poll(() => rows('Picked')).toEqual(['Alpha']);
    await expect.element(page.getByRole('option', { name: 'Beta' })).toHaveFocus();
    await userEvent.keyboard(' {ArrowDown}{ArrowDown} {Control>}{Enter}{/Control}');
    await expect.poll(() => rows('Picked')).toEqual(['Alpha', 'Beta', 'Delta']);
  });

  it('moves a row on double click and cleans up after the flight', async () => {
    await render(<TransferList {...base} />);
    await userEvent.dblClick(page.getByRole('option', { name: 'Alpha' }));
    await expect.poll(() => rows('Picked')).toEqual(['Alpha']);
    await settled();
    await expect.poll(() => document.querySelectorAll('[data-transfer-flight]').length).toBe(0);
    await expect.poll(() => (page.getByRole('option', { name: 'Alpha' }).element() as HTMLElement).style.opacity).toBe('');
  });

  it('says how many moved and where, for one and for several', async () => {
    await render(<TransferList {...base} />);
    const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;
    await userEvent.dblClick(page.getByRole('option', { name: 'Alpha' }));
    await expect.poll(said).toContain('1 moved to Picked');
    await button('Move all to Picked').click();
    await expect.poll(said).toContain('2 moved to Picked');
  });

  it('does nothing when disabled', async () => {
    await render(<TransferList {...base} disabled />);
    await expect.element(button('Move all to Picked')).toHaveAttribute('aria-disabled', 'true');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('handles an empty set and a thousand items', async () => {
    const many = Array.from({ length: 1000 }, (_, i) => ({ value: `n${i}`, label: `Row ${i}` }));
    await render(<TransferList items={many} sourceTitle="All" targetTitle="Picked" />);
    await button('Move all to Picked').click();
    await expect.poll(() => rows('Picked').length).toBe(1000);
    expect(document.querySelectorAll('[data-transfer-flight]').length).toBeLessThanOrEqual(6);
  });
});

describe('TransferList in a form', () => {
  const form = () => document.querySelector('form')!;

  it('goes back to the first choice when the form is reset', async () => {
    await render(
      <form>
        <TransferList {...base} name="picked" defaultValue={['b']} />
        <button type="reset">Reset</button>
      </form>,
    );
    await button('Move all to Picked').click();
    await button('Reset').click();
    await expect.poll(() => rows('Picked')).toEqual(['Beta']);
    expect(new FormData(form()).getAll('picked')).toEqual(['b']);
  });

  it('sends nothing while disabled', async () => {
    await render(
      <form>
        <TransferList {...base} name="picked" defaultValue={['b']} disabled />
      </form>,
    );
    expect(new FormData(form()).getAll('picked')).toEqual([]);
  });

  it('says how many rows a search leaves', async () => {
    await render(<TransferList {...base} />);
    const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;
    await page.getByRole('searchbox', { name: 'Search All' }).fill('ta');
    await expect.poll(said).toContain('2 matches');
    await page.getByRole('searchbox', { name: 'Search All' }).fill('zz');
    await expect.poll(said).toContain('No matches');
  });

  it('does not claim a move that was refused', async () => {
    await render(<TransferList {...base} value={[]} />);
    const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;
    document.querySelector('[data-snitt-announcer=polite]')!.textContent = '';
    await button('Move all to Picked').click();
    expect(said()).not.toContain('moved');
  });

  it('keeps your place in a long list after a keyboard move', async () => {
    const many = Array.from({ length: 30 }, (_, at) => ({ value: `${at}`, label: `Jacket ${at + 1}`, disabled: at === 11 }));
    await render(<TransferList {...base} items={many} searchable={false} />);
    const row = page.getByRole('option', { name: 'Jacket 11', exact: true });
    await row.click();
    await userEvent.keyboard('{Control>}{Enter}{/Control}');
    // The next one is disabled, so focus takes the one after it.
    await expect.element(page.getByRole('option', { name: 'Jacket 13', exact: true })).toHaveFocus();
    await userEvent.keyboard('{End} {Control>}{Enter}{/Control}');
    // Nothing after the last one, so the one before it.
    await expect.element(page.getByRole('option', { name: 'Jacket 29', exact: true })).toHaveFocus();
  });
});
