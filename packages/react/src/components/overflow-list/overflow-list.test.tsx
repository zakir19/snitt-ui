import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { DropdownMenuItem } from '../dropdown-menu/dropdown-menu.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { OverflowList, OverflowListItem, type OverflowListProps } from './overflow-list.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const names = ['One', 'Two', 'Three', 'Four', 'Five', 'Six'];

function Row({ width, onPick, list = names, ...props }: OverflowListProps & { width: number; onPick?: (name: string) => void; list?: string[] }) {
  return (
    <div style={{ width }} data-testid="box">
      <OverflowList aria-label="Things" role="group" {...props}>
        {list.map((name) => (
          <OverflowListItem key={name} menu={<DropdownMenuItem onClick={() => onPick?.(name)}>{name}</DropdownMenuItem>}>
            <button type="button" style={{ width: 80 }}>
              {name}
            </button>
          </OverflowListItem>
        ))}
      </OverflowList>
    </div>
  );
}

const shown = () =>
  [...document.querySelectorAll('[data-overflow-item]:not([data-overflowed])')].map((item) => item.textContent);
const box = () => page.getByTestId('box').element() as HTMLElement;
const trigger = () => page.getByRole('button', { name: /more$/ });

describe('OverflowList', () => {
  it('shows what fits and follows its width', async () => {
    const onOverflowChange = vi.fn();
    await render(<Row width={300} onOverflowChange={onOverflowChange} />);
    await expect.poll(shown).toEqual(['One', 'Two', 'Three']);
    await expect.element(trigger()).toHaveAccessibleName('3 more');
    expect(onOverflowChange).toHaveBeenLastCalledWith(3);
    box().style.width = '600px';
    await expect.poll(() => shown().length).toBe(6);
    await expect.element(trigger()).not.toBeInTheDocument();
    box().style.width = '200px';
    await expect.poll(shown).toEqual(['One', 'Two']);
  });

  it('can fold from the start or the middle', async () => {
    const screen = await render(<Row width={300} collapse="start" />);
    await expect.poll(shown).toEqual(['Four', 'Five', 'Six']);
    await screen.rerender(<Row width={350} collapse="middle" />);
    await expect.poll(shown).toEqual(['One', 'Five', 'Six']);
  });

  it('runs a hidden item from the menu, with the keyboard', async () => {
    const onPick = vi.fn();
    await render(<Row width={300} onPick={onPick} />);
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await userEvent.tab();
    await expect.element(trigger()).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('menuitem', { name: 'Four' })).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledExactlyOnceWith('Four');
    await expect.element(trigger()).toHaveFocus();
  });

  it('gives focus to the menu when the focused item folds away', async () => {
    await render(<Row width={600} />);
    (page.getByRole('button', { name: 'Six' }).element() as HTMLElement).focus();
    box().style.width = '300px';
    await expect.element(trigger()).toHaveFocus();
  });

  it('copes with nothing, one item and hundreds', async () => {
    const screen = await render(<Row width={300} list={[]} />);
    await expect.element(trigger()).not.toBeInTheDocument();
    await screen.rerender(<Row width={300} list={['Only']} />);
    await expect.poll(shown).toEqual(['Only']);
    await screen.rerender(<Row width={300} list={Array.from({ length: 300 }, (_, i) => `N${i}`)} />);
    await expect.element(trigger()).toHaveAccessibleName('297 more');
  });

  it('names the menu in the plural form of what it holds', async () => {
    const labels = { 'overflow-list': { more: { one: '{count} till sak', other: '{count} till saker' } } };
    const view = (list: string[]) => (
      <LocaleProvider locale="sv-SE" labels={labels}>
        <Row width={300} list={list} />
      </LocaleProvider>
    );
    const menu = () => page.getByRole('button', { name: / till sak(er)?$/ });
    const screen = await render(view(names.slice(0, 4)));
    await expect.element(menu()).toHaveAccessibleName('1 till sak');
    await screen.rerender(view(names));
    await expect.element(menu()).toHaveAccessibleName('3 till saker');
  });

  it('keeps its width in a row that would let it shrink', async () => {
    await render(
      <div style={{ display: 'flex', width: 800 }}>
        <OverflowList>
          {names.map((name) => (
            <OverflowListItem key={name}>{name}</OverflowListItem>
          ))}
        </OverflowList>
      </div>,
    );
    await expect.poll(() => shown().length).toBe(6);
  });

  it('measures the same inside something that is scaled, such as a dialog coming in', async () => {
    await render(
      <div style={{ scale: '0.7' }}>
        <Row width={300} />
      </div>,
    );
    await expect.poll(shown).toEqual(['One', 'Two', 'Three']);
  });

  it('keeps focus in the row when the menu button is no longer needed', async () => {
    await render(<Row width={300} />);
    await expect.poll(shown).toEqual(['One', 'Two', 'Three']);
    (trigger().element() as HTMLElement).focus();
    box().style.width = '600px';
    await expect.element(page.getByRole('button', { name: 'Six' })).toHaveFocus();
  });
});
