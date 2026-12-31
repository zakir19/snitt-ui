import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { findViolations, settled } from '../../../test/a11y.ts';
import { CalendarHeatmap, Heatmap } from './heatmap.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const cells = [
  { row: 'Mon', column: '09', value: 0 },
  { row: 'Mon', column: '11', value: 5 },
  { row: 'Tue', column: '09', value: 20 },
  { row: 'Tue', column: '11', value: null },
];

const focused = () => document.activeElement as HTMLElement;
const tooltip = () => document.querySelector<HTMLElement>('[data-slot="heatmap-tooltip"]')!;

describe('Heatmap', () => {
  it('is a named grid whose cells say their values', async () => {
    await render(<Heatmap label="Visits" data={cells} />);
    await expect.element(page.getByRole('grid', { name: 'Visits' })).toBeInTheDocument();
    await expect.element(page.getByRole('gridcell', { name: 'Tue, 09: 20' })).toBeInTheDocument();
    await expect.element(page.getByRole('gridcell', { name: 'Tue, 11: No data' })).toBeInTheDocument();
  });

  it('shades by share of the largest value', async () => {
    await render(<Heatmap label="Visits" data={cells} />);
    const levels = [...document.querySelectorAll('[data-slot="heatmap-cell"]')].map((cell) => cell.getAttribute('data-level'));
    expect(levels).toEqual(['0', '1', '4', null]);
  });

  it('is one tab stop, moved by arrows, with a tooltip that Escape closes', async () => {
    await render(<Heatmap label="Visits" data={cells} />);
    await userEvent.tab();
    expect(focused().textContent).toBe('Mon, 09: 0');
    await userEvent.keyboard('{ArrowRight}');
    expect(focused().textContent).toBe('Mon, 11: 5');
    await userEvent.keyboard('{ArrowDown}');
    expect(focused().textContent).toBe('Tue, 11: No data');
    await userEvent.keyboard('{Home}');
    expect(focused().textContent).toBe('Tue, 09: 20');
    await expect.element(tooltip()).toHaveClass('opacity-100');
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(tooltip()).toHaveClass('opacity-0');
    await userEvent.tab();
    expect(document.querySelector('[data-slot="heatmap"]')!.contains(focused())).toBe(false);
  });

  it('leaves the shortcuts of the browser alone', async () => {
    await render(<Heatmap label="Visits" data={cells} />);
    await userEvent.tab();
    for (const modifier of ['altKey', 'metaKey'] as const) {
      const press = new KeyboardEvent('keydown', { key: 'ArrowRight', [modifier]: true, bubbles: true, cancelable: true });
      focused().dispatchEvent(press);
      expect(press.defaultPrevented).toBe(false);
    }
    expect(focused().textContent).toBe('Mon, 09: 0');
  });

  it('moves the other way right to left', async () => {
    await render(
      <div dir="rtl">
        <Heatmap label="Visits" data={cells} />
      </div>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused().textContent).toBe('Mon, 11: 5');
  });

  it('puts days in weeks, fills gaps with nothing and starts at the newest day', async () => {
    await render(
      <CalendarHeatmap
        label="Orders"
        data={[
          { date: '2026-06-01', value: 2 },
          { date: '2026-06-10', value: 4 },
          { date: '2026-06-10', value: 1 },
        ]}
      />,
    );
    await settled();
    expect(document.querySelectorAll('[data-slot="heatmap-cell"]')).toHaveLength(10);
    await userEvent.tab();
    expect(focused().textContent).toContain('Jun 10');
    expect(focused().textContent).toContain(': 5');
    await userEvent.keyboard('{ArrowLeft}');
    expect(focused().textContent).toContain('Jun 3');
    expect(focused().textContent).toContain(': 0');
  });

  it('shows a year without falling over, scrolled to its end', async () => {
    await page.viewport(360, 640);
    await render(<CalendarHeatmap label="Orders" data={[]} from="2025-01-01" to="2026-12-31" />);
    const box = document.querySelector<HTMLElement>('[data-slot="heatmap-scroller"]')!;
    expect(box.scrollLeft).toBeGreaterThan(0);
    await page.viewport(1024, 768);
  });

  it('says when there is nothing to show', async () => {
    await render(<Heatmap label="Visits" data={[]} />);
    await expect.element(page.getByText('No data for this period')).toBeVisible();
  });
});
