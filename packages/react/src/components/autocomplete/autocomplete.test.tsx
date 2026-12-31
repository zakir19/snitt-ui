import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '../dialog/dialog.tsx';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from './autocomplete.tsx';
import Async from './examples/async.tsx';
import Search from './examples/search.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const fruit = ['Apple', 'Apricot', 'Banana', 'Pineapple'];
const field = page.getByRole('combobox', { name: 'Fruit' });
const option = (name: string) => page.getByRole('option', { name, exact: true });
const listbox = page.getByRole('listbox');

function Example({ onValueChange, mode }: { onValueChange?: (value: string) => void; mode?: 'list' | 'both' }) {
  return (
    <Autocomplete items={fruit} onValueChange={onValueChange} mode={mode}>
      <AutocompleteInput aria-label="Fruit" />
      <AutocompleteContent>
        <AutocompleteList>
          {(item: string) => (
            <AutocompleteItem key={item} value={item}>
              {item}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

const marks = () => [...document.querySelectorAll('[data-slot=autocomplete-match]')].map((node) => node.textContent);

describe('Autocomplete', () => {
  it('keeps any text and marks the typed part of each suggestion', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await userEvent.tab();
    await userEvent.keyboard('app');
    await expect.element(option('Apple')).toBeVisible();
    await expect.element(option('Pineapple')).toBeVisible();
    await expect.poll(marks).toEqual(['App', 'app']);
    await userEvent.keyboard('z');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(field).toHaveValue('appz');
    expect(onValueChange).toHaveBeenLastCalledWith('appz', expect.anything());
  });

  it('passes axe while open, in both modes', async () => {
    await render(<Example />);
    await field.fill('ap');
    await expect.element(listbox).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('takes a suggestion with the keyboard and keeps focus', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('ap{ArrowDown}{ArrowDown}{Enter}');
    await expect.element(field).toHaveValue('Apricot');
    await expect.element(field).toHaveFocus();
    await expect.element(listbox).not.toBeInTheDocument();
  });

  it('fills the field as the arrows move, with mode both', async () => {
    await render(<Example mode="both" />);
    await userEvent.tab();
    await userEvent.keyboard('ap{ArrowDown}');
    await expect.element(field).toHaveValue('Apple');
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
  });

  it('wipes in the rest of a suggestion picked with the pointer, not with reduced motion', async () => {
    const animate = vi.spyOn(HTMLInputElement.prototype, 'animate');
    const wipes = () => animate.mock.calls.filter(([frames]) => frames !== null && 'clipPath' in frames).length;
    await render(<Example />);
    await field.fill('app');
    await option('Apple').click();
    await expect.element(field).toHaveValue('Apple');
    await expect.poll(wipes).toBe(1);
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await field.fill('ban');
    await option('Banana').click();
    await expect.element(field).toHaveValue('Banana');
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(wipes()).toBe(1);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
    animate.mockRestore();
  });

  it('sends the form when a suggestion is pressed', async () => {
    await render(<Search />);
    const search = page.getByRole('combobox', { name: 'Search the shop' });
    await search.fill('wool');
    await page.getByRole('option', { name: 'wool socks' }).click();
    await expect.element(page.getByText('Searched for “wool socks”')).toBeVisible();
  });

  it('says that a lookup is running, then how much it found', async () => {
    await render(<Async />);
    await page.getByRole('combobox', { name: 'Delivery address' }).fill('stor');
    await expect.element(page.getByText('Looking up addresses')).toBeVisible();
    await expect.element(page.getByText('2 addresses found'), { timeout: 4000 }).toBeVisible();
  });

  it('works inside a dialog: Escape closes the suggestions first', async () => {
    await render(
      <Dialog>
        <DialogTrigger>Edit order</DialogTrigger>
        <DialogContent>
          <DialogTitle>Edit order</DialogTitle>
          <Example />
        </DialogContent>
      </Dialog>,
    );
    await page.getByRole('button', { name: 'Edit order' }).click();
    await field.fill('ban');
    await expect.element(option('Banana')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(page.getByRole('dialog')).toBeVisible();
  });

  it('keeps the marked part as it was while the list leaves', async () => {
    await render(<Example />);
    await field.fill('app');
    await expect.element(option('Apple')).toBeVisible();
    const seen: string[] = [];
    const popup = document.querySelector('[data-slot=autocomplete-content]')!;
    const observer = new MutationObserver(() => seen.push(...marks().map((text) => text ?? '')));
    observer.observe(popup, { subtree: true, childList: true, characterData: true, attributes: true });
    await option('Apple').click();
    await expect.element(listbox).not.toBeInTheDocument();
    observer.disconnect();
    expect(seen.length).toBeGreaterThan(0);
    expect(seen.filter((text) => text.length > 3)).toEqual([]);
  });

  it('closes on Escape and empties on the second one', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('ap');
    await expect.element(listbox).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(listbox).not.toBeInTheDocument();
    await expect.element(field).toHaveValue('ap');
    await userEvent.keyboard('{Escape}');
    await expect.element(field).toHaveValue('');
  });

});
