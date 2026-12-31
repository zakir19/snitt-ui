import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandFooter,
  CommandInput,
  CommandList,
  rankCommands,
  scoreCommand,
  type CommandEntry,
} from './command.tsx';
import { createRef } from 'react';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const commands: CommandEntry[] = [
  { value: 'orders', label: 'Orders', group: 'Go to' },
  { value: 'new', label: 'New order', group: 'Actions', keywords: ['create sale'] },
  { value: 'assign', label: 'Assign to', group: 'Actions', commands: [{ value: 'maja', label: 'Maja Lindqvist' }] },
  { value: 'gone', label: 'Delete shop', group: 'Actions', disabled: true },
];

const field = page.getByRole('combobox', { name: 'Search commands' });
const option = (name: string | RegExp) => page.getByRole('option', { name });
const names = () => [...document.querySelectorAll('[role=option]')].map((node) => node.textContent);

function Palette(props: Partial<React.ComponentProps<typeof Command>>) {
  return (
    <Command items={commands} {...props}>
      <CommandInput />
      <CommandList />
      <CommandEmpty />
      <CommandFooter />
    </Command>
  );
}

describe('ranking', () => {
  const score = (query: string, label: string, keywords?: string[]) => scoreCommand(query, { label, keywords });

  it('prefers the start of the name, then a word, initials, the middle and a slip', () => {
    const order = [
      score('or', 'Orders'),
      score('or', 'New order'),
      score('ps', 'Packing slip'),
      score('rde', 'Orders'),
      score('ordres', 'Orders'),
    ];
    expect(order).toEqual([...order].sort((a, b) => b - a));
    expect(order.every((value) => value > 0)).toBe(true);
  });

  it('reads accents, several words and keywords', () => {
    expect(score('sjo', 'Elin Sjöberg')).toBeGreaterThan(0);
    expect(score('order new', 'New order')).toBeGreaterThan(0);
    expect(score('sale', 'New order', ['create sale'])).toBeGreaterThan(0);
    expect(score('xyz', 'New order')).toBe(0);
    expect(score('ot', 'Orders')).toBe(0);
  });

  it('orders groups by their best row and puts recent rows first', () => {
    expect(rankCommands(commands, 'new').map((group) => group.heading)).toEqual(['Actions']);
    const first = rankCommands(commands, '', { recent: ['new'], recentHeading: 'Recent' });
    expect(first.map((group) => group.heading)).toEqual(['Recent', 'Go to', 'Actions']);
    expect(first[2]?.items.map((item) => item.value)).toEqual(['assign', 'gone']);
  });
});

describe('Command', () => {
  it('highlights the first row, narrows as you type and runs with Enter', async () => {
    const onRun = vi.fn();
    const onRecentChange = vi.fn();
    await render(<Palette onRun={onRun} onRecentChange={onRecentChange} />);
    await field.click();
    await expect.element(option('Orders')).toHaveAttribute('data-highlighted');
    await userEvent.keyboard('new');
    await expect.poll(names).toEqual(['New order']);
    await userEvent.keyboard('{Enter}');
    expect(onRun.mock.calls[0]?.[0].value).toBe('new');
    expect(onRecentChange).toHaveBeenCalledWith(['new']);
    await expect.element(field).toHaveValue('new');
  });

  it('says so when nothing matches and how many rows there are', async () => {
    await render(<Palette />);
    await field.fill('order');
    await expect.element(page.getByRole('status').filter({ hasText: '2 results' })).toBeInTheDocument();
    await field.fill('zzzz');
    await expect.element(page.getByText('Nothing matches. Try a shorter word.')).toBeVisible();
  });

  it('counts one result in the singular', async () => {
    await render(<Palette />);
    await field.fill('new');
    await expect.element(page.getByRole('status').filter({ hasText: '1 result' })).toHaveTextContent('1 result');
  });

  it('opens a page and goes back with Backspace', async () => {
    await render(<Palette />);
    await field.click();
    await userEvent.keyboard('assign{Enter}');
    await expect.element(option('Maja Lindqvist')).toBeVisible();
    await expect.element(field).toHaveValue('');
    await expect.element(page.getByRole('button', { name: 'Back: Assign to' })).toBeVisible();
    await userEvent.keyboard('{Backspace}');
    await expect.element(option(/Assign to/)).toBeVisible();
  });

  it('keeps focus in the field while arrows move the highlight', async () => {
    await render(<Palette />);
    await field.click();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(option(/New order/)).toHaveAttribute('data-highlighted');
    await expect.element(field).toHaveFocus();
  });
});

describe('CommandDialog', () => {
  const dialog = page.getByRole('dialog', { name: 'Command palette' });
  const Example = ({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) => (
    <CommandDialog trigger={<button type="button">Search</button>} onOpenChange={onOpenChange}>
      <Palette />
    </CommandDialog>
  );

  it('opens with the shortcut, closes with Escape and returns focus', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Control>}k{/Control}');
    await expect.element(dialog).toBeVisible();
    await expect.element(field).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Search' })).toHaveFocus();
  });

  it('closes after a row is chosen', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await page.getByRole('button', { name: 'Search' }).click();
    await option('Orders').click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it('has no violations while open', async () => {
    await render(<Example />);
    await page.getByRole('button', { name: 'Search' }).click();
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      expect((await findViolations()).join('\n')).toBe('');
    }
  });
});

describe('Command in an app', () => {
  it('keeps scrolling back to the top when the list has a ref', async () => {
    const ref = createRef<HTMLDivElement>();
    const many = Array.from({ length: 60 }, (_, i) => ({ value: `n${i}`, label: `Row ${i}` }));
    await render(
      <Command items={many}>
        <CommandInput />
        <CommandList ref={ref} />
      </Command>,
    );
    expect(ref.current).not.toBeNull();
    ref.current!.scrollTop = 400;
    await field.fill('row');
    await expect.poll(() => ref.current!.scrollTop).toBe(0);
  });

  it('marks the typed letters after an emoji, and tells Korean syllables apart', async () => {
    await render(<Palette items={[{ value: 'ski', label: '🎿 Ski wax' }]} />);
    await field.fill('ski');
    await expect.poll(() => document.querySelector('[data-slot=command-match]')?.textContent).toBe('Ski');
    expect(scoreCommand('한', { label: '하' })).toBe(0);
    expect(scoreCommand('sjo', { label: 'Elin Sjöberg' })).toBeGreaterThan(0);
  });

  it('keeps focus in the field after the page chip goes back', async () => {
    await render(<Palette />);
    await field.click();
    await userEvent.keyboard('assign{Enter}');
    await page.getByRole('button', { name: 'Back: Assign to' }).click();
    await expect.element(field).toHaveFocus();
  });

  it('clears the search on Escape before it closes the dialog', async () => {
    await render(
      <CommandDialog trigger={<button type="button">Search</button>}>
        <Palette />
      </CommandDialog>,
    );
    await page.getByRole('button', { name: 'Search' }).click();
    await field.fill('ord');
    await userEvent.keyboard('{Escape}');
    await expect.element(field).toHaveValue('');
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  });

  it('names the list of rows', async () => {
    await render(<Palette />);
    await expect.element(page.getByRole('listbox')).toHaveAccessibleName(/./);
  });
});
