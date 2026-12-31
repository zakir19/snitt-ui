import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { ancestorsOf, copyText, findMatches, formatPath, idOf, rowsOf } from './data.ts';
import { JsonViewer, JsonViewerFold, JsonViewerSearch } from './json-viewer.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const data = { id: 7, tags: ['wool', 'rain'], owner: { name: 'Noor', 'e-mail': 'noor@nordlund.example' }, note: null };
const row = (name: string) => page.getByRole('treeitem', { name, exact: true });
const rows = () => [...document.querySelectorAll<HTMLElement>('[data-json-row]')];
const announced = () => document.querySelector('[data-snitt-announcer="polite"]')?.textContent;
const count = () => document.querySelector('[data-slot="json-viewer-count"]')?.textContent;
const allow = () => vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.className = '';
});

describe('the data', () => {
  it('writes paths that can be pasted', () => {
    expect(formatPath('$', ['lines', 0, 'sku'])).toBe('$.lines[0].sku');
    expect(formatPath('order', ['e-mail', 'två ord', 'ö'])).toBe('order["e-mail"]["två ord"].ö');
  });

  it('copies strings as they are and the rest as JSON, also when it holds itself', () => {
    expect(copyText({ value: 'a "b"', kind: 'string' })).toBe('a "b"');
    const loop: Record<string, unknown> = { big: 10n, map: new Map([['a', 1]]) };
    loop.self = loop;
    expect(JSON.parse(copyText({ value: loop, kind: 'object' }))).toEqual({ big: '10', map: { a: 1 }, self: '[Circular]' });
    expect(rowsOf(loop, () => true).filter((item) => item.circular)).toHaveLength(1);
  });

  it('groups a long list by hundreds, and finds the way into the groups', () => {
    const list = Array.from({ length: 12_345 }, (_, index) => `item ${index}`);
    const closed = rowsOf(list, (_id, depth, _kind, group) => !group && depth < 1);
    expect(closed).toHaveLength(3);
    expect(closed[1]!.range).toEqual([0, 9999]);
    expect(ancestorsOf(list, [10_234])).toEqual([idOf([]), idOf([], [10_000, 12_344]), idOf([], [10_200, 10_299])]);
    const open = new Set(ancestorsOf(list, [10_234]));
    expect(rowsOf(list, (id) => open.has(id)).some((item) => item.id === idOf([10_234]))).toBe(true);
  });

  it('finds keys and values without minding accents or case', () => {
    expect(findMatches({ city: 'Malmö', Malmo: 1, other: ['x'] }, 'malmo')).toEqual([['city'], ['Malmo']]);
    expect(findMatches(data, '  ')).toEqual([]);
  });
});

describe('JsonViewer', () => {
  it('is a tree with one tab stop that says what each row holds', async () => {
    await render(<JsonViewer data={data} />);
    await expect.element(page.getByRole('tree', { name: 'JSON' })).toBeVisible();
    await expect.element(row('id: 7')).toHaveAttribute('aria-level', '2');
    await expect.element(row('tags: 2 items')).toHaveAttribute('aria-expanded', 'false');
    await expect.element(row('owner: 2 keys')).toHaveAttribute('aria-posinset', '3');
    expect(rows().filter((item) => item.tabIndex === 0)).toHaveLength(1);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('is walked, opened and closed by keyboard', async () => {
    await render(<JsonViewer data={data} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.element(row('tags: 2 items')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(row('tags: 2 items')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(row('0: "wool"')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(row('tags: 2 items')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(rows()).toHaveLength(5);
    await userEvent.keyboard('{Enter}');
    expect(rows()).toHaveLength(7);
    await userEvent.keyboard(' ');
    expect(rows()).toHaveLength(5);
    await userEvent.keyboard('{End}');
    await expect.element(row('note: null')).toHaveFocus();
    await userEvent.keyboard('{Home}o');
    await expect.element(row('owner: 2 keys')).toHaveFocus();
    await userEvent.keyboard('*');
    expect(rows()).toHaveLength(9);
  });

  it('folds with the pointer and leaves nothing running', async () => {
    await render(<JsonViewer data={data} />);
    await row('owner: 2 keys').click();
    await expect.element(row('name: "Noor"')).toBeVisible();
    await row('owner: 2 keys').click();
    await row('owner: 2 keys').click();
    expect(rows()).toHaveLength(7);
    const box = document.querySelector<HTMLElement>('[data-slot="json-viewer-body"]')!;
    await expect.poll(() => box.getAnimations({ subtree: true }).filter((item) => item.playState === 'running').length).toBe(0);
    expect(box.style.overflow).toBe('');
  });

  it('copies the value and the path, from the buttons on the row', async () => {
    const write = allow();
    await render(<JsonViewer data={data} name="order" />);
    await row('owner: 2 keys').hover();
    await page.getByRole('button', { name: 'Copy value' }).click();
    expect(JSON.parse(write.mock.calls.at(-1)![0])).toEqual(data.owner);
    await expect.poll(announced).toContain('Value copied');
    await page.getByRole('button', { name: 'Copy path' }).click();
    expect(write).toHaveBeenLastCalledWith('order.owner');
    await expect.poll(announced).toContain('Path copied');
  });

  it('copies by keyboard, by shortcut or by tabbing to the buttons', async () => {
    const write = allow();
    await render(<JsonViewer data={data} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}{Control>}c{/Control}');
    await userEvent.keyboard('{Alt>}c{/Alt}');
    expect(write.mock.calls.map(([text]) => text)).toEqual(['7', '$.id']);
    await userEvent.tab();
    await expect.element(page.getByRole('button', { name: 'Copy value' })).toHaveFocus();
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(write.mock.calls.map(([text]) => text)).toEqual(['7', '$.id', '$.id']);
  });

  it('says when the browser refuses to copy', async () => {
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
    await render(<JsonViewer data={data} />);
    await userEvent.tab();
    await userEvent.keyboard('{Control>}c{/Control}');
    await expect.poll(() => document.querySelector('[data-snitt-announcer="assertive"]')?.textContent).toContain('Copy failed');
    await expect.element(page.getByRole('button', { name: 'Copy value' })).toHaveAttribute('data-status', 'failed');
  });

  it('searches, opens the way to each match and steps with Enter', async () => {
    await render(
      <JsonViewer data={data}>
        <JsonViewerSearch />
      </JsonViewer>,
    );
    const field = page.getByRole('searchbox', { name: 'Search keys and values' });
    await field.fill('noor');
    await expect.poll(count).toBe('1 of 2');
    await expect.element(row('name: "Noor"')).toHaveAttribute('data-match');
    await userEvent.keyboard('{Enter}');
    await expect.poll(count).toBe('2 of 2');
    await expect.element(row('e-mail: "noor@nordlund.example"')).toHaveAttribute('data-match');
    await userEvent.keyboard('{Shift>}{Enter}{/Shift}');
    await expect.poll(count).toBe('1 of 2');
    await expect.poll(announced).toContain('2 matches');
    expect((await findViolations()).join('\n')).toBe('');
    await field.fill('nothing like it');
    await expect.poll(count).toBe('No matches');
    await expect.element(page.getByRole('button', { name: 'Next match' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('does not repeat the number of matches when the same data comes again', async () => {
    const tree = () => (
      <JsonViewer data={{ city: 'Malmö' }}>
        <JsonViewerSearch />
      </JsonViewer>
    );
    const screen = await render(tree());
    await page.getByRole('searchbox').fill('malmo');
    await expect.poll(announced).toBe('1 match');
    document.querySelector('[data-snitt-announcer="polite"]')!.textContent = '';
    await screen.rerender(tree());
    await screen.rerender(tree());
    expect(announced()).toBe('');
  });

  it('brings a match deep in a long list and a long string into view', async () => {
    const list = Array.from({ length: 1000 }, (_, index) => ({ sku: `NL-${index}` }));
    list[900] = { sku: `${'long text '.repeat(10)}needle` };
    await render(
      <JsonViewer data={list}>
        <JsonViewerSearch />
      </JsonViewer>,
    );
    await page.getByRole('searchbox').fill('needle');
    await expect.poll(() => document.querySelector('[data-match]')?.getAttribute('aria-expanded')).toBe('true');
    const box = document.querySelector<HTMLElement>('[data-slot="json-viewer-body"]')!.getBoundingClientRect();
    const match = document.querySelector('[data-match]')!.getBoundingClientRect();
    expect(match.top).toBeGreaterThanOrEqual(box.top - 1);
    expect(match.bottom).toBeLessThanOrEqual(box.bottom + 1);
    expect(rows().length).toBeLessThan(150);
  });

  it('opens and closes everything', async () => {
    await render(
      <JsonViewer data={data}>
        <JsonViewerFold />
      </JsonViewer>,
    );
    await page.getByRole('button', { name: 'Expand all' }).click();
    expect(rows()).toHaveLength(9);
    await page.getByRole('button', { name: 'Collapse all' }).click();
    expect(rows()).toHaveLength(5);
  });

  it('unfolds a long string and draws only so much of a huge one', async () => {
    await render(<JsonViewer data={{ body: 'x'.repeat(100_000) }} />);
    const item = page.getByRole('treeitem').nth(1);
    await expect.element(item).toHaveAttribute('aria-expanded', 'false');
    await item.click();
    await expect.element(page.getByText('95,000 more characters. Copy takes all of it.')).toBeVisible();
    expect(item.element().textContent.length).toBeLessThan(5200);
  });

  it('jumps the highlight with the row in focus and keeps the buttons on it', async () => {
    await render(<JsonViewer data={data} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    const current = document.querySelectorAll('[data-json-current]');
    expect(current).toHaveLength(1);
    expect(current[0]).toBe(document.activeElement);
    const bar = document.querySelector<HTMLElement>('[data-slot="json-viewer-actions"]')!;
    const middle = (element: Element) => element.getBoundingClientRect().top + element.getBoundingClientRect().height / 2;
    await expect.poll(() => Math.abs(middle(bar) - middle(document.activeElement!))).toBeLessThan(3);
    const mark = document.querySelector('[data-slot="json-viewer-highlight"]')!;
    expect(Math.abs(middle(mark) - middle(document.activeElement!))).toBeLessThan(3);
    // Closing a branch with rows still travelling must not squash it.
    await row('owner: 2 keys').click();
    await row('owner: 2 keys').click();
    await expect.poll(() => mark.getBoundingClientRect().height).toBeGreaterThan(20);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('takes odd values, empty ones and none at all', async () => {
    const screen = await render(<JsonViewer data={{ a: [], b: {}, c: NaN, d: () => 1, e: new Date(0), f: undefined }} />);
    await expect.element(row('a: 0 items')).not.toHaveAttribute('aria-expanded');
    await expect.element(row('c: NaN')).toBeVisible();
    await expect.element(row('d: ƒ')).toBeVisible();
    await expect.element(row('e: "1970-01-01T00:00:00.000Z"')).toBeVisible();
    await screen.rerender(<JsonViewer data={undefined} />);
    await expect.element(page.getByText('No data')).toBeVisible();
    await screen.rerender(<JsonViewer data="just text" />);
    await expect.element(row('"just text"')).toBeVisible();
  });

  it('keeps focus in the tree when the data changes under it', async () => {
    const screen = await render(<JsonViewer data={data} />);
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await screen.rerender(<JsonViewer data={{ id: 8 }} />);
    expect(document.activeElement?.getAttribute('role')).toBe('treeitem');
  });
});
