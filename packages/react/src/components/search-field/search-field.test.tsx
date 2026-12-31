import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { SearchField } from './search-field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const box = () => page.getByRole('searchbox', { name: 'Search' });
const clear = () => page.getByRole('button', { name: 'Clear search' });

describe('SearchField', () => {
  it('offers to clear only when there is text, and keeps focus after', async () => {
    const onClear = vi.fn();
    const onValueChange = vi.fn();
    await render(<SearchField aria-label="Search" onClear={onClear} onValueChange={(value) => onValueChange(value)} />);
    await expect.element(clear()).not.toBeInTheDocument();
    await box().fill('jacket');
    await clear().click();
    await expect.element(box()).toHaveValue('');
    await expect.element(box()).toHaveFocus();
    expect(onClear).toHaveBeenCalledOnce();
    expect(onValueChange).toHaveBeenLastCalledWith('');
  });

  it('searches on Enter and clears on Escape, then lets Escape through', async () => {
    const onSearch = vi.fn();
    const onOutside = vi.fn();
    await render(
      // eslint-disable-next-line jsx-a11y/no-static-element-interactions
      <div onKeyDown={(event) => event.key === 'Escape' && onOutside()}>
        <SearchField aria-label="Search" onSearch={onSearch} />
      </div>,
    );
    await box().fill('boots');
    await userEvent.keyboard('{Enter}');
    expect(onSearch).toHaveBeenCalledWith('boots');
    await userEvent.keyboard('{Escape}');
    await expect.element(box()).toHaveValue('');
    expect(onOutside).not.toHaveBeenCalled();
    await userEvent.keyboard('{Escape}');
    expect(onOutside).toHaveBeenCalledOnce();
  });

  it('takes focus with its shortcut from anywhere', async () => {
    await render(<SearchField aria-label="Search" shortcut="/" />);
    await userEvent.keyboard('/');
    await expect.element(box()).toHaveFocus();
    await expect.element(box()).toHaveValue('');
    await expect.element(box()).toHaveAttribute('aria-keyshortcuts', '/');
  });

  it('shows a spinner only when loading lasts', async () => {
    const screen = await render(<SearchField aria-label="Search" loading />);
    const spinner = () => document.querySelector('[data-slot="search-field-icon"] [data-slot="swap"] > span:not([data-ghost]) [data-slot="spinner"]');
    expect(spinner()).toBeNull();
    await expect.poll(spinner).not.toBeNull();
    await screen.rerender(<SearchField aria-label="Search" />);
    await expect.poll(spinner).toBeNull();
  });

  it('cannot be cleared when read-only', async () => {
    await render(<SearchField aria-label="Search" readOnly defaultValue="socks" />);
    await expect.element(clear()).not.toBeInTheDocument();
    await userEvent.tab();
    await userEvent.keyboard('{Escape}');
    await expect.element(box()).toHaveValue('socks');
  });
});

describe('SearchField, review', () => {
  it('goes back to its starting text when the form is reset', async () => {
    await render(
      <form>
        <SearchField aria-label="Search" defaultValue="hat" />
        <button type="reset">Reset</button>
      </form>,
    );
    await box().fill('boots');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.element(box()).toHaveValue('hat');
  });
});
