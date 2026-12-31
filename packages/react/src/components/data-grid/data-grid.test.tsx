import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { parseNumber, toCsv } from './columns.ts';
import { DataGrid, dataGridColumns, type DataGridProps } from './data-grid.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

interface Person {
  id: string;
  name: string;
  team: string;
  age: number;
}

const people: Person[] = [
  { id: '1', name: 'Maja', team: 'shop', age: 41 },
  { id: '2', name: 'Aksel', team: 'warehouse', age: 29 },
  { id: '3', name: 'Noor', team: 'shop', age: 35 },
  { id: '4', name: 'Jonas', team: 'warehouse', age: 52 },
];

const column = dataGridColumns<Person>();
const columns = [
  column('name', { header: 'Name', rowHeader: true, editable: true, validate: (name) => (name ? undefined : 'Give a name') }),
  column('team', {
    header: 'Team',
    type: 'select',
    options: [
      { value: 'shop', label: 'Shop' },
      { value: 'warehouse', label: 'Warehouse' },
    ],
  }),
  column('age', { header: 'Age', type: 'number', editable: true }),
];

function Grid(props: Partial<DataGridProps<Person>>) {
  return <DataGrid aria-label="People" data={people} columns={columns} getRowId={(person) => person.id} {...props} />;
}

const rows = () => [...document.querySelectorAll<HTMLElement>('tbody tr[data-key]')];
const names = () => rows().map((row) => row.querySelector('[data-col=name]')?.textContent);
const cell = (row: string, col: string) => document.querySelector<HTMLElement>(`[data-row="${row}"][data-col="${col}"]`)!;
const head = (col: string) => cell('@head', col);
const press = (keys: string) => userEvent.keyboard(keys);
const focused = () => `${(document.activeElement as HTMLElement).dataset.row}:${(document.activeElement as HTMLElement).dataset.col}`;

describe('DataGrid', () => {
  it('is a named grid with row and column counts', async () => {
    await render(<Grid />);
    const grid = page.getByRole('grid', { name: 'People' });
    await expect.element(grid).toHaveAttribute('aria-rowcount', '5');
    await expect.element(grid).toHaveAttribute('aria-colcount', '3');
    await expect.element(page.getByRole('rowheader', { name: 'Maja' })).toBeVisible();
  });

  it('sorts from the header, up, down and off, and says so', async () => {
    await render(<Grid />);
    const button = page.getByRole('button', { name: 'Age', exact: true });
    await button.click();
    await expect.poll(names).toEqual(['Aksel', 'Noor', 'Maja', 'Jonas']);
    await expect.element(page.getByRole('columnheader', { name: 'Age' })).toHaveAttribute('aria-sort', 'ascending');
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain('Sorted by Age, ascending');
    await button.click();
    await expect.poll(names).toEqual(['Jonas', 'Maja', 'Noor', 'Aksel']);
    await button.click();
    await expect.poll(names).toEqual(['Maja', 'Aksel', 'Noor', 'Jonas']);
  });

  it('sorts by several columns with Shift', async () => {
    const onStateChange = vi.fn();
    await render(<Grid onStateChange={onStateChange} />);
    await page.getByRole('button', { name: 'Team', exact: true }).click();
    await userEvent.keyboard('{Shift>}');
    await page.getByRole('button', { name: 'Age', exact: true }).click();
    await userEvent.keyboard('{/Shift}');
    await expect.poll(names).toEqual(['Noor', 'Maja', 'Aksel', 'Jonas']);
    expect(onStateChange.mock.calls.at(-1)![0].sorting.map((entry: { id: string }) => entry.id)).toEqual(['team', 'age']);
  });

  it('filters by text, number range and options', async () => {
    await render(<Grid />);
    await page.getByRole('button', { name: 'Filter Name' }).click();
    await page.getByRole('textbox', { name: 'Contains' }).fill('a');
    await expect.poll(names).toEqual(['Maja', 'Aksel', 'Jonas']);
    expect((await findViolations()).join('\n')).toBe('');
    await press('{Escape}');

    await page.getByRole('button', { name: 'Filter Age' }).click();
    await page.getByRole('spinbutton', { name: 'From' }).fill('40');
    await expect.poll(names).toEqual(['Maja', 'Jonas']);
    await press('{Escape}');

    await page.getByRole('button', { name: 'Filter Team' }).click();
    await page.getByRole('checkbox', { name: 'Warehouse' }).click();
    await expect.poll(names).toEqual(['Jonas']);
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('1 row');
  });

  it('searches every column, and offers to clear when nothing matches', async () => {
    await render(<Grid toolbar />);
    await page.getByRole('searchbox', { name: 'Search' }).fill('wareh');
    await expect.poll(names).toEqual(['Aksel', 'Jonas']);
    await page.getByRole('searchbox', { name: 'Search' }).fill('zzz');
    await expect.element(page.getByRole('heading', { name: 'No matching rows' })).toBeVisible();
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect.poll(() => rows().length).toBe(4);
  });

  it('pages the rows and keeps the count', async () => {
    await render(<Grid pageSize={3} pageSizeOptions={[3, 10]} />);
    await expect.poll(() => rows().length).toBe(3);
    await page.getByRole('button', { name: /next/i }).click();
    await expect.poll(names).toEqual(['Jonas']);
    await expect.element(page.getByRole('row').nth(1)).toHaveAttribute('aria-rowindex', '5');
  });

  it('selects rows, ranges with Shift and everything across pages', async () => {
    const clear = vi.fn();
    await render(<Grid selectable pageSize={3} selectionActions={(selected) => <span onClick={clear}>{selected.map((p) => p.name).join()}</span>} />);
    await page.getByRole('checkbox', { name: 'Select row Maja' }).click();
    await userEvent.keyboard('{Shift>}');
    await page.getByRole('checkbox', { name: 'Select row Noor' }).click();
    await userEvent.keyboard('{/Shift}');
    await expect.element(page.getByText('Maja,Aksel,Noor')).toBeVisible();
    await expect.element(page.getByText('3 of 4 selected')).toBeVisible();
    expect(rows().map((row) => row.getAttribute('aria-selected'))).toEqual(['true', 'true', 'true']);

    await page.getByRole('checkbox', { name: 'Select all rows' }).click();
    await expect.element(page.getByText('4 of 4 selected')).toBeVisible();
  });

  it('counts one row and several in words that fit', async () => {
    const screen = await render(<Grid selectable data={people.slice(0, 1)} />);
    await expect.element(page.getByText('1 row', { exact: true })).toBeVisible();
    await screen.rerender(<Grid selectable />);
    await expect.element(page.getByText('4 rows', { exact: true })).toBeVisible();
  });

  it('has one tab stop and moves between cells with the keys', async () => {
    await render(
      <>
        <button>before</button>
        <Grid selectable />
        <button>after</button>
      </>,
    );
    await page.getByRole('button', { name: 'before' }).click();
    await press('{Tab}');
    expect(focused()).toBe('@head:_select');
    await press('{Tab}');
    await expect.element(page.getByRole('button', { name: 'after' })).toHaveFocus();
    await press('{Shift>}{Tab}{/Shift}');
    await press('{ArrowDown}{ArrowRight}');
    expect(focused()).toBe('1:name');
    await press('{End}');
    expect(focused()).toBe('1:age');
    await press('{Control>}{End}{/Control}');
    expect(focused()).toBe('4:age');
    await press('{Control>}{Home}{/Control}');
    expect(focused()).toBe('@head:_select');
    await press('{PageDown}');
    expect(focused()).toMatch(/^4:/);
    await press(' ');
    await expect.element(page.getByRole('checkbox', { name: 'Select row Jonas' })).toBeChecked();
  });

  it('mirrors left and right in a right-to-left page', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Grid />);
    head('name').focus();
    await press('{ArrowLeft}');
    expect(focused()).toBe('@head:team');
    document.documentElement.dir = 'ltr';
  });

  it('sorts and resizes from the header with keys', async () => {
    await render(<Grid />);
    head('name').focus();
    await press('{Enter}');
    await expect.poll(names).toEqual(['Aksel', 'Jonas', 'Maja', 'Noor']);
    expect(focused()).toBe('@head:name');
    const width = head('name').getBoundingClientRect().width;
    const before = document.querySelector<HTMLElement>('col')!.style.width;
    await press('{Alt>}{ArrowRight}{/Alt}');
    await expect.poll(() => document.querySelector<HTMLElement>('col')!.style.width).toBe(`${parseFloat(before) + 16}px`);
    expect(head('name').getBoundingClientRect().width).toBeGreaterThanOrEqual(width);
    await press('{F2}');
    await expect.element(page.getByRole('button', { name: 'Name', exact: true })).toHaveFocus();
    await press('{Escape}');
    expect(focused()).toBe('@head:name');
  });

  it('pins, moves and hides columns from the menu', async () => {
    await render(<Grid />);
    const order = () => [...document.querySelectorAll('thead th[data-col]')].map((th) => th.getAttribute('data-col'));
    await page.getByRole('button', { name: 'Options for Age' }).click();
    await page.getByRole('menuitem', { name: 'Move earlier' }).click();
    await expect.poll(order).toEqual(['name', 'age', 'team']);
    await expect.poll(() => document.querySelector('[role=menu]')).toBeNull();
    await page.getByRole('button', { name: 'Options for Team' }).click();
    await page.getByRole('menuitem', { name: 'Pin to start' }).click();
    await expect.poll(order).toEqual(['team', 'name', 'age']);
    expect(getComputedStyle(cell('1', 'team')).position).toBe('sticky');
    await expect.poll(() => document.querySelector('[role=menu]')).toBeNull();
    await page.getByRole('button', { name: 'Options for Age' }).click();
    await page.getByRole('menuitem', { name: 'Hide column' }).click();
    await expect.poll(order).toEqual(['team', 'name']);
    // Focus goes to the column next to the hidden one, not to the top of the page.
    await expect.poll(focused).toBe('@head:name');
  });

  it('moves a column by dragging its name, without sorting it', async () => {
    const onStateChange = vi.fn();
    await render(<Grid onStateChange={onStateChange} />);
    const handle = page.getByRole('button', { name: 'Name', exact: true }).element() as HTMLElement;
    const from = handle.getBoundingClientRect();
    const to = head('age').getBoundingClientRect();
    const at = (type: string, x: number, target: EventTarget = window) =>
      target.dispatchEvent(new PointerEvent(type, { clientX: x, button: 0, bubbles: true, pointerType: 'mouse' }));
    at('pointerdown', from.x + 5, handle);
    at('pointermove', from.x + 20);
    at('pointermove', to.right);
    at('pointerup', to.right);
    handle.click();
    await expect.poll(() => onStateChange.mock.calls.at(-1)?.[0].columnOrder).toEqual(['team', 'age', 'name']);
    expect(onStateChange.mock.calls.at(-1)![0].sorting).toEqual([]);
  });

  it('edits with Enter, keeps wrong values open and drops them with Escape', async () => {
    const onCellEdit = vi.fn();
    await render(<Grid onCellEdit={onCellEdit} />);
    cell('1', 'name').focus();
    await press('{Enter}');
    const field = page.getByRole('textbox', { name: 'Name' });
    await expect.element(field).toHaveFocus();
    await field.fill('');
    await press('{Enter}');
    await expect.element(page.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await press('{Escape}');
    await expect.poll(focused).toBe('1:name');
    expect(onCellEdit).not.toHaveBeenCalled();

    await press('{F2}');
    await page.getByRole('textbox', { name: 'Name' }).fill('Maj');
    await press('{Enter}');
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ columnId: 'name', rowId: '1', value: 'Maj' }));
    await expect.poll(focused).toBe('2:name');
  });

  it('starts editing when you type, and reads numbers', async () => {
    const onCellEdit = vi.fn();
    await render(<Grid onCellEdit={onCellEdit} />);
    cell('2', 'age').focus();
    await press('6');
    await expect.element(page.getByRole('textbox', { name: 'Age' })).toHaveValue('6');
    await press('1{Enter}');
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ value: 61 }));
    cell('2', 'age').focus();
    await press('x{Enter}');
    await expect.poll(() => document.querySelector('[data-slot=data-grid-error]')?.textContent).toBe('Type a number, such as 1200');
  });

  it('groups rows with counts and opens a group', async () => {
    await render(<Grid initialState={{ grouping: ['team'] }} />);
    await expect.poll(() => rows().length).toBe(2);
    expect(rows()[0]!.textContent).toContain('Shop2');
    await page.getByRole('button', { name: /Shop/ }).click();
    await expect.poll(() => rows().length).toBe(4);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('opens a row to show its details', async () => {
    await render(<Grid renderDetail={(person) => <p>About {person.name}</p>} />);
    await page.getByRole('button', { name: 'Show details for Maja' }).click();
    await expect.element(page.getByText('About Maja')).toBeVisible();
    await page.getByRole('button', { name: 'Hide details for Maja' }).click();
    await expect.element(page.getByText('About Maja')).not.toBeInTheDocument();
  });

  it('brings a saved view back and reports changes', async () => {
    const onStateChange = vi.fn();
    await render(
      <Grid onStateChange={onStateChange} initialState={{ sorting: [{ id: 'age', desc: true }], columnVisibility: { team: false }, density: 'compact' }} />,
    );
    await expect.poll(names).toEqual(['Jonas', 'Maja', 'Noor', 'Aksel']);
    expect(document.querySelector('[data-col=team]')).toBeNull();
    expect(cell('1', 'name').getBoundingClientRect().height).toBeLessThan(36);
    await page.getByRole('button', { name: 'Age', exact: true }).click();
    expect(onStateChange).toHaveBeenCalled();
    expect(() => JSON.stringify(onStateChange.mock.calls[0]![0])).not.toThrow();
  });

  it('shows placeholders, errors and an empty state', async () => {
    const retry = vi.fn();
    function States() {
      const [state, setState] = useState<'loading' | 'error' | 'empty'>('loading');
      return (
        <>
          <button onClick={() => setState(state === 'loading' ? 'error' : 'empty')}>next</button>
          <Grid data={[]} loading={state === 'loading'} error={state === 'error' ? 'The server did not answer.' : undefined} onRetry={retry} />
        </>
      );
    }
    await render(<States />);
    await expect.poll(() => document.querySelectorAll('[data-slot=data-grid-skeleton]').length).toBeGreaterThan(0);
    await expect.element(page.getByRole('grid')).toHaveAttribute('aria-busy', 'true');
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('button', { name: 'next' }).click();
    await page.getByRole('button', { name: 'Try again' }).click();
    expect(retry).toHaveBeenCalledOnce();
    await page.getByRole('button', { name: 'next' }).click();
    await expect.element(page.getByRole('heading', { name: 'Nothing here yet' })).toBeVisible();
  });

  it('writes a spreadsheet-safe CSV of the visible columns', () => {
    const text = toCsv(columns.slice(0, 2), [{ id: '9', name: '=SUM(A1), "x"', team: 'shop', age: 1 }], 'en', { yes: 'Yes', no: 'No' });
    expect(text).toBe('Name,Team\r\n"\'=SUM(A1), ""x""",Shop');
  });

  it('handles ten thousand rows, and focus survives scrolling away', async () => {
    const many = Array.from({ length: 10_000 }, (_, index) => ({ id: String(index), name: `P${index}`, team: 'shop', age: index }));
    const started = performance.now();
    await render(<Grid data={many} scrollClassName="h-80" />);
    expect(performance.now() - started).toBeLessThan(3000);
    await expect.poll(() => rows().length).toBeLessThan(40);
    await expect.element(page.getByRole('grid')).toHaveAttribute('aria-rowcount', '10001');
    const box = document.querySelector<HTMLElement>('[data-slot=data-grid-scroller]')!;

    cell('0', 'name').focus();
    box.scrollTop = 200_000;
    await expect.poll(() => cell('5000', 'name') !== null).toBe(true);
    expect(focused()).toBe('0:name');
    await press('{ArrowDown}');
    await expect.poll(focused).toBe('1:name');
    await press('{Control>}{End}{/Control}');
    await expect.poll(focused).toBe('9999:age');
    const last = cell('9999', 'age').getBoundingClientRect();
    expect(last.bottom).toBeLessThanOrEqual(box.getBoundingClientRect().bottom + 1);
    await press('{PageUp}');
    await expect.poll(() => Number(focused().split(':')[0])).toBeLessThan(9999);
  });

  it('asks for more near the end', async () => {
    const onEndReached = vi.fn();
    const many = Array.from({ length: 30 }, (_, index) => ({ id: String(index), name: `P${index}`, team: 'shop', age: index }));
    await render(<Grid data={many} onEndReached={onEndReached} scrollClassName="h-60" />);
    await expect.element(page.getByRole('rowheader', { name: 'P0', exact: true })).toBeVisible();
    expect(onEndReached).not.toHaveBeenCalled();
    document.querySelector<HTMLElement>('[data-slot=data-grid-scroller]')!.scrollTop = 5000;
    await expect.poll(() => onEndReached.mock.calls.length).toBe(1);
  });

  it('reads a number the way the locale writes it', () => {
    expect(parseNumber('2,499', 'en-US')).toBe(2499);
    expect(parseNumber('1,234.5', 'en-US')).toBe(1234.5);
    expect(parseNumber('1,5', 'en-US')).toBe(1.5);
    expect(parseNumber('2 499,50', 'sv-SE')).toBe(2499.5);
    expect(parseNumber('2.499', 'de-DE')).toBe(2499);
    expect(parseNumber('2.5', 'de-DE')).toBe(2.5);
    expect(parseNumber('x', 'en-US')).toBeNaN();
  });

  it('counts selected rows against all rows, also when a filter hides some', async () => {
    await render(<Grid selectable initialState={{ rowSelection: { '1': true, '2': true }, globalFilter: 'Noor' }} />);
    await expect.element(page.getByText('2 of 4 selected')).toBeVisible();
  });

  it('counts group and detail rows, so no row is numbered past the end', async () => {
    const screen = await render(<Grid initialState={{ grouping: ['team'], expanded: { 'team:shop': true } }} />);
    const grid = page.getByRole('grid').element();
    const last = () => Math.max(...rows().map((row) => Number(row.getAttribute('aria-rowindex'))));
    await expect.poll(() => rows().length).toBe(4);
    expect(Number(grid.getAttribute('aria-rowcount'))).toBe(last());
    await screen.unmount();
    await render(<Grid renderDetail={(person) => <p>{person.name}</p>} initialState={{ expanded: { '1': true } }} />);
    await expect.poll(() => rows().length).toBe(5);
    expect(Number(page.getByRole('grid').element().getAttribute('aria-rowcount'))).toBe(last());
  });

  it('draws the first screen of a long list on the server', () => {
    const many = Array.from({ length: 200 }, (_, index) => ({ id: String(index), name: `P${index}`, team: 'shop', age: index }));
    expect(renderToString(<Grid data={many} />)).toContain('P0');
  });

  it('keeps the thousands when you type a number as it is shown', async () => {
    const onCellEdit = vi.fn();
    await render(<Grid onCellEdit={onCellEdit} />);
    cell('1', 'age').focus();
    await press('2,499{Enter}');
    expect(onCellEdit).toHaveBeenCalledWith(expect.objectContaining({ value: 2499 }));
  });
});

describe('DataGrid with little room, on touch', () => {
  const real = window.matchMedia.bind(window);
  // The browser here has a mouse, so the pointer is made coarse by hand.
  const touch = () =>
    vi
      .spyOn(window, 'matchMedia')
      .mockImplementation((query) =>
        query === '(pointer: coarse)' ? ({ matches: true, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList) : real(query),
      );
  const narrow = (props: Partial<DataGridProps<Person>> = {}) => (
    <div style={{ width: 327 }}>
      <Grid {...props} />
    </div>
  );
  const box = () => document.querySelector<HTMLElement>('[data-slot=data-grid-scroller]')!.getBoundingClientRect();
  const nameIn = (col: string) => head(col).querySelector<HTMLElement>('[data-slot=data-grid-sort] > span')!;

  it('shows more than one column, with names you can read', async () => {
    const spy = touch();
    await render(narrow({ selectable: true }));
    await expect.poll(() => head('team').getBoundingClientRect().right).toBeLessThanOrEqual(box().right);
    for (const col of ['name', 'team']) expect(nameIn(col).scrollWidth).toBeLessThanOrEqual(nameIn(col).clientWidth);
    // A part of the next one shows that there is more.
    expect(head('age').getBoundingClientRect().left).toBeLessThan(box().right);
    spy.mockRestore();
  });

  it('opens the whole column menu from the name, by touch and by keys', async () => {
    const spy = touch();
    await render(narrow());
    const name = page.getByRole('button', { name: 'Options for Name' });
    await name.click();
    for (const item of ['Filter Name', 'Sort ascending', 'Pin to start', 'Move later', 'Hide column']) {
      await expect.element(page.getByRole('menuitem', { name: item })).toBeVisible();
    }
    expect((await findViolations()).join('\n')).toBe('');
    await page.getByRole('menuitem', { name: 'Sort ascending' }).click();
    await expect.poll(names).toEqual(['Aksel', 'Jonas', 'Maja', 'Noor']);
    await expect.poll(() => document.querySelector('[role=menu]')).toBeNull();

    head('name').focus();
    await press('{Alt>}{ArrowDown}{/Alt}');
    await page.getByRole('menuitem', { name: 'Filter Name' }).click();
    await page.getByRole('textbox').fill('Ma');
    await expect.poll(names).toEqual(['Maja']);
    await press('{Escape}');
    await expect.poll(() => head('name').querySelector('[data-filtered]')).not.toBeNull();
    // Focus comes back to the header it left from.
    await expect.poll(() => head('name').contains(document.activeElement)).toBe(true);
    spy.mockRestore();
  });

  it('keeps the header as it is where there is room', async () => {
    const spy = touch();
    await render(
      <div style={{ width: 700 }}>
        <Grid />
      </div>,
    );
    await expect.element(page.getByRole('button', { name: 'Name', exact: true })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Options for Name' })).toBeVisible();
    spy.mockRestore();
  });

  it('counts and hands over picks from pages a server has moved on from', async () => {
    const actions = vi.fn((_rows: Person[]) => null);
    function Server() {
      const [state, setState] = useState({ pagination: { pageIndex: 0, pageSize: 2 } });
      const from = state.pagination.pageIndex * 2;
      return (
        <>
          <button onClick={() => setState({ pagination: { pageIndex: 1, pageSize: 2 } })}>Second page</button>
          <Grid manual selectable selectionActions={actions} pageSize={2} rowCount={4} data={people.slice(from, from + 2)} state={state} />
        </>
      );
    }
    await render(<Server />);
    await page.getByRole('checkbox', { name: 'Select row Maja' }).click();
    await page.getByRole('button', { name: 'Second page' }).click();
    await expect.element(page.getByText('1 of 4 selected')).toBeVisible();
    await expect.element(page.getByRole('checkbox', { name: 'Select all rows' })).toHaveAttribute('aria-checked', 'mixed');
    await page.getByRole('checkbox', { name: 'Select row Noor' }).click();
    await expect.element(page.getByText('2 of 4 selected')).toBeVisible();
    expect(actions.mock.calls.at(-1)![0].map((person) => person.name)).toEqual(['Maja', 'Noor']);
  });

  it('says the new width when a column is resized from the keyboard', async () => {
    await render(<Grid />);
    const head = document.querySelector<HTMLElement>('th[data-col="name"]')!;
    head.focus();
    await userEvent.keyboard('{Alt>}{ArrowRight}{/Alt}');
    await expect
      .poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent)
      .toContain(`Name is ${Math.round(head.getBoundingClientRect().width)} pixels wide`);
  });
});
