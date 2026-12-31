import { createRef } from 'react';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from './table.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Sample({ rows = 3, selected = [] as number[], ...props }: React.ComponentProps<typeof Table> & { rows?: number; selected?: number[] }) {
  return (
    <Table {...props}>
      <TableCaption>Orders</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Order</TableHead>
          <TableHead numeric>Total</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {Array.from({ length: rows }, (_, index) => (
          <TableRow key={index} selected={selected.includes(index)}>
            <TableCell>{`#${index}`}</TableCell>
            <TableCell numeric label="Total">{`${index * 10} kr`}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

const box = () => document.querySelector<HTMLElement>('[data-slot=table-container]')!;
const cells = () => [...document.querySelectorAll<HTMLElement>('tbody td:first-child')];
const radius = (element: HTMLElement) => {
  const style = getComputedStyle(element);
  return [style.borderStartStartRadius, style.borderEndStartRadius].map(parseFloat);
};

describe('Table', () => {
  it('is a table with a name, column headers and rows', async () => {
    await render(<Sample />);
    await expect.element(page.getByRole('table', { name: 'Orders' })).toBeVisible();
    await expect.element(page.getByRole('columnheader', { name: 'Total' })).toHaveAttribute('scope', 'col');
    expect(page.getByRole('row').elements()).toHaveLength(4);
  });

  it('lines numbers up at the end with digits of one width', async () => {
    await render(<Sample />);
    const cell = page.getByRole('cell', { name: '10 kr' }).element();
    expect(getComputedStyle(cell).textAlign).toBe('end');
    expect(getComputedStyle(cell).fontVariantNumeric).toContain('tabular-nums');
  });

  it('is not a tab stop when nothing scrolls', async () => {
    await render(<Sample />);
    await expect.element(page.getByRole('table')).toBeVisible();
    expect(box().hasAttribute('tabindex')).toBe(false);
    expect(box().hasAttribute('role')).toBe(false);
  });

  it('can be focused and scrolled when it overflows, and takes the name of the table', async () => {
    await render(<Sample rows={40} containerClassName="max-h-40" />);
    await expect.element(page.getByRole('region', { name: 'Orders' })).toHaveAttribute('tabindex', '0');
    await userEvent.tab();
    await expect.element(page.getByRole('region', { name: 'Orders' })).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    await expect.poll(() => box().scrollTop).toBeGreaterThan(0);
  });

  it('keeps the header in view', async () => {
    await render(<Sample rows={40} stickyHeader containerClassName="max-h-40" />);
    box().scrollTop = 300;
    const header = page.getByRole('columnheader', { name: 'Order' }).element();
    await expect.poll(() => header.getBoundingClientRect().top - box().getBoundingClientRect().top).toBeCloseTo(0, 0);
  });

  it('joins neighbouring selected rows into one block', async () => {
    await render(<Sample rows={5} selected={[1, 2, 3]} />);
    const [, first, middle, last] = cells() as [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
    await expect.poll(() => radius(first)[0]).toBeGreaterThan(0);
    expect(radius(first)[1]).toBe(0);
    expect(radius(middle)).toEqual([0, 0]);
    await expect.poll(() => radius(last)[1]).toBeGreaterThan(0);
    expect(radius(last)[0]).toBe(0);
    expect(first.closest('tr')!.dataset.state).toBe('selected');
  });

  it('becomes a labelled list in a narrow space and keeps its roles', async () => {
    await page.viewport(360, 640);
    await render(<Sample stack />);
    // Found by label, not by name: the test runner reads the CSS alt text of the label wrongly.
    const cell = document.querySelectorAll<HTMLElement>('td[data-label]')[1]!;
    expect(cell.getAttribute('role')).toBe('cell');
    expect(getComputedStyle(cell).display).toBe('grid');
    expect(getComputedStyle(cell, '::before').content).toContain('Total');
    await expect.element(page.getByRole('columnheader', { name: 'Total' })).toBeInTheDocument();
    await page.viewport(1024, 768);
    await expect.poll(() => getComputedStyle(cell).display).toBe('table-cell');
  });

  it('stays readable with long words in every column', async () => {
    await page.viewport(320, 640);
    await render(
      <Table aria-label="Files">
        <TableBody>
          <TableRow>
            <TableCell>a_very_long_file_name_that_will_not_wrap_on_its_own_at_all.pdf</TableCell>
          </TableRow>
        </TableBody>
      </Table>,
    );
    await expect.element(page.getByRole('region', { name: 'Files' })).toBeVisible();
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
    await page.viewport(1024, 768);
  });

  it('forwards the ref and takes a class', async () => {
    const ref = createRef<HTMLTableElement>();
    await render(<Table ref={ref} className="table-fixed" aria-label="Empty" />);
    expect(ref.current?.classList.contains('table-fixed')).toBe(true);
  });

  it('keeps focus on the box when the rows change or stop overflowing', async () => {
    const screen = await render(<Sample rows={40} containerClassName="max-h-40" />);
    await userEvent.tab();
    const region = page.getByRole('region', { name: 'Orders' });
    await expect.element(region).toHaveFocus();
    await screen.rerender(<Sample rows={41} containerClassName="max-h-40" />);
    await expect.element(region).toHaveFocus();
    await screen.rerender(<Sample rows={1} containerClassName="max-h-40" />);
    await expect.poll(() => box().scrollHeight <= box().clientHeight).toBe(true);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(document.activeElement).toBe(box());
    box().blur();
    await expect.poll(() => box().hasAttribute('tabindex')).toBe(false);
  });
});
