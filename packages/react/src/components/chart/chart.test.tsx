import * as Recharts from 'recharts';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { BarGraph, ChartContainer, ChartTooltip, ChartTooltipContent, DonutGraph, LineGraph, ScatterGraph } from './chart.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const data = [
  { month: '2026-01', stores: 10, online: 5 },
  { month: '2026-02', stores: 20, online: 8 },
  { month: '2026-03', stores: 30, online: 12 },
];
const series = [
  { key: 'stores', label: 'Stores' },
  { key: 'online', label: 'Online' },
];

const surface = () => page.getByRole('application', { name: 'Sales' });
const tooltip = () => document.querySelector('[data-slot=graph-tooltip]')!;
const open = () => tooltip().hasAttribute('data-open');
const bars = (root: Element) => [...root.querySelectorAll<SVGPathElement>('[data-slot=graph-bar]')];
const slot = (node: Element) => node.getAttribute('fill');

describe('graphs', () => {
  it('writes a table with every value, under the name of the graph', async () => {
    await render(<LineGraph label="Sales" data={data} index="month" series={series} />);
    const table = page.getByRole('table', { name: 'Sales' });
    await expect.element(table).toBeInTheDocument();
    await expect.element(table).toMatchTextContent('MonthStoresOnline');
    await expect.element(table).toMatchTextContent('Feb 2026208');
  });

  it('shows the table in place of the plot and comes back', async () => {
    await render(<LineGraph label="Sales" data={data} index="month" series={series} />);
    const height = document.querySelector('[data-slot=graph]')!.getBoundingClientRect().height;
    await userEvent.click(page.getByRole('button', { name: 'Show table' }));
    await expect.element(page.getByRole('region', { name: 'Sales' })).toBeVisible();
    // Its name changes, so a pressed state on top would say the opposite.
    await expect.element(page.getByRole('button', { name: 'Show chart' })).not.toHaveAttribute('aria-pressed');
    expect(document.querySelector('[data-slot=graph]')!.getBoundingClientRect().height).toBe(height);
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.click(page.getByRole('button', { name: 'Show chart' }));
    await expect.element(surface()).toBeVisible();
  });

  it('walks the points with the keyboard, says them, and closes with Escape', async () => {
    await render(<LineGraph label="Sales" data={data} index="month" series={series} />);
    (surface().element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(open).toBe(true);
    expect(tooltip().textContent).toContain('Jan 2026');
    await userEvent.keyboard('{ArrowRight}');
    expect(tooltip().textContent).toContain('Feb 2026');
    await userEvent.keyboard('{End}');
    expect(tooltip().textContent).toContain('Mar 2026');
    await userEvent.keyboard('{ArrowRight}');
    expect(tooltip().textContent).toContain('Mar 2026');
    await userEvent.keyboard('{Home}');
    expect(tooltip().textContent).toContain('Jan 2026');
    await userEvent.keyboard('{ArrowLeft}');
    expect(tooltip().textContent).toContain('Jan 2026');
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('Stores 10');
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.poll(open).toBe(false);
  });

  it('runs the arrows the other way right to left', async () => {
    await render(
      <LocaleProvider locale="en-US" direction="rtl">
        <LineGraph label="Sales" data={data} index="month" series={series} />
      </LocaleProvider>,
    );
    (surface().element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
    await expect.poll(() => tooltip().textContent).toContain('Feb 2026');
  });

  it('opens the tooltip under the pointer and gives the total of a stack', async () => {
    await render(<BarGraph stacked label="Sales" data={data} index="month" series={series} />);
    await expect.poll(() => bars(document.body).length).toBe(6);
    await userEvent.hover(surface(), { position: { x: 120, y: 100 } });
    await expect.poll(open).toBe(true);
    expect(tooltip().textContent).toContain('Total');
    expect(document.querySelectorAll('[data-slot=graph-bar][data-active]')).toHaveLength(2);
    await userEvent.unhover(surface());
    await expect.poll(open).toBe(false);
  });

  it('keeps the colour of a series when another is hidden', async () => {
    const { container } = await render(<BarGraph label="Sales" data={data} index="month" series={series} />);
    await expect.poll(() => bars(container).length).toBe(6);
    const online = slot(bars(container)[3]!);
    await userEvent.click(page.getByRole('button', { name: 'Stores' }));
    await expect.element(page.getByRole('button', { name: 'Stores' })).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => bars(container).length).toBe(3);
    expect(slot(bars(container)[0]!)).toBe(online);
  });

  it('keeps colours when series are filtered out from outside', async () => {
    const { container, rerender } = await render(<BarGraph label="Sales" data={data} index="month" series={['stores', 'online']} />);
    await expect.poll(() => bars(container).length).toBe(6);
    const online = slot(bars(container)[3]!);
    await rerender(<BarGraph label="Sales" data={data} index="month" series={['online']} />);
    await expect.poll(() => bars(container).length).toBe(3);
    expect(slot(bars(container)[0]!)).toBe(online);
  });

  it('moves bars to new values without growing them in at first', async () => {
    const one = [{ key: 'stores', label: 'Stores' }];
    const rows = [{ month: 'a', stores: 100 }, { month: 'b', stores: 50 }];
    const { container, rerender } = await render(<BarGraph label="Sales" data={rows} index="month" series={one} />);
    await expect.poll(() => bars(container).length).toBe(2);
    const tall = () => bars(container)[1]!.getBBox().height;
    const before = tall();
    expect(before).toBeGreaterThan(50);
    const seen: number[] = [];
    let watching = true;
    const watch = (): void => {
      if (bars(container)[1]) seen.push(tall());
      if (watching) requestAnimationFrame(watch);
    };
    watch();
    await rerender(<BarGraph label="Sales" data={[rows[0]!, { month: 'b', stores: 100 }]} index="month" series={one} />);
    await expect.poll(tall).toBeGreaterThan(before * 1.9);
    watching = false;
    // On its way it was somewhere in between.
    expect(seen.some((height) => height > before * 1.1 && height < before * 1.8)).toBe(true);
    // Not the new height first and then the old one again: apart from the spring's
    // own small overshoot it only ever grows.
    expect(seen.every((height, at) => at === 0 || height > seen[at - 1]! - before * 0.2)).toBe(true);
  });

  it('keeps the last tick in place while the axis settles', async () => {
    const rows = (value: number) => [{ d: 'a', v: value }, { d: 'b', v: value / 2 }];
    const { container, rerender } = await render(<BarGraph label="Sales" data={rows(1900)} index="d" series={['v']} />);
    await expect.poll(() => bars(container).length).toBe(2);
    const top = () => [...container.querySelectorAll('.recharts-cartesian-axis-tick-value')].some((tick) => tick.textContent === '1,500');
    const seen: boolean[] = [];
    let watching = true;
    const watch = (): void => {
      seen.push(top());
      if (watching) requestAnimationFrame(watch);
    };
    await rerender(<BarGraph label="Sales" data={rows(1400)} index="d" series={['v']} />);
    watch();
    await expect.poll(() => seen.length, { timeout: 4000 }).toBeGreaterThan(60);
    watching = false;
    const first = seen.indexOf(true);
    expect(first).toBeGreaterThanOrEqual(0);
    expect(seen.slice(first).every(Boolean)).toBe(true);
  });

  it('keeps two rows of one name apart', async () => {
    const { container } = await render(<BarGraph label="Sales" data={[{ d: 'a', v: 10 }, { d: 'a', v: 100 }]} index="d" series={['v']} />);
    await expect.poll(() => bars(container).length).toBe(2);
    expect(bars(container)[1]!.getBBox().height).toBeGreaterThan(bars(container)[0]!.getBBox().height * 5);
  });

  it('carries scatter points to a new scale from where they were', async () => {
    const rows = (up: number) => [{ p: 1, s: 0 }, { p: 2, s: 50 }, { p: 3, s: up }];
    const { container, rerender } = await render(<ScatterGraph label="Sales" data={rows(100)} x="p" y="s" />);
    const height = () => container.querySelectorAll('[data-slot=graph-point]')[1]!.getBoundingClientRect().top;
    await expect.poll(() => container.querySelectorAll('[data-slot=graph-point]').length).toBe(3);
    await settled();
    const before = height();
    await rerender(<ScatterGraph label="Sales" data={rows(400)} x="p" y="s" />);
    // The first frame is still about where it was, and it then sinks as the scale grows.
    expect(Math.abs(height() - before)).toBeLessThan(10);
    await expect.poll(height).toBeGreaterThan(before + 50);
  });

  it('leaves the shortcuts of the browser alone', async () => {
    await render(<LineGraph label="Sales" data={data} index="month" series={series} />);
    const press = new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, bubbles: true, cancelable: true });
    surface().element().dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  });

  it('handles gaps, negative values and no data', async () => {
    const { container, rerender } = await render(
      <LineGraph label="Sales" data={[{ d: 'a', v: -5 }, { d: 'b', v: null }, { d: 'c', v: 5 }]} index="d" series={['v']} />,
    );
    await expect.element(page.getByRole('table')).toMatchTextContent('b–');
    await rerender(<LineGraph label="Sales" data={[]} index="d" series={['v']} />);
    await expect.element(page.getByText('No data for this period')).toBeVisible();
    await rerender(<LineGraph label="Sales" data={[]} index="d" series={['v']} loading />);
    await expect.element(page.getByRole('status', { name: 'Loading chart' })).toBeVisible();
    expect(container.querySelector('[data-slot=graph-empty]')).toBeNull();
  });

  it('draws one point and a thousand points', async () => {
    const { container, rerender } = await render(<LineGraph label="Sales" data={[{ d: 'a', v: 4 }]} index="d" series={['v']} />);
    await expect.poll(() => container.querySelectorAll('circle').length).toBeGreaterThan(0);
    // Names no other test has had measured, which Recharts would remember.
    const many = Array.from({ length: 1000 }, (_, at) => ({ d: `row ${at}`, v: Math.sin(at / 40) * 100 }));
    const measure = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    await rerender(<LineGraph label="Sales" data={many} index="d" series={['v']} />);
    await settled();
    expect(container.querySelector('.recharts-line-curve')).not.toBeNull();
    // Only the names that fit are written, without measuring all thousand to find them.
    // One is the width of a space. Each one costs a layout of the whole table.
    expect(measure.mock.contexts.filter((node) => (node as Element).id === 'recharts_measurement_span').length).toBeLessThan(5);
    measure.mockRestore();
    expect(container.querySelectorAll('.recharts-xAxis .recharts-cartesian-axis-tick').length).toBeLessThan(40);
  });

  it('gathers small slices as Other and shows the pointed slice in the middle', async () => {
    const rows = Array.from({ length: 11 }, (_, at) => ({ name: `Kind ${at + 1}`, units: 100 - at * 5 }));
    const { container } = await render(<DonutGraph label="Stock" data={rows} index="name" value="units" />);
    await expect.poll(() => container.querySelectorAll('[data-slot=graph-slice]').length).toBe(8);
    (page.getByRole('application', { name: 'Stock' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => container.querySelectorAll('[data-slot=graph-slice][data-active]').length).toBe(1);
    await expect.element(page.getByText('Kind 1 · 12%')).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: /Other/ })).toBeVisible();
  });

  it('gives its ref, id and other attributes to the outer box', async () => {
    const ref = { current: null as HTMLDivElement | null };
    const { container } = await render(<DonutGraph ref={ref} id="stock" title="Stock today" className="max-w-80" label="Stock" data={[{ n: 'Boots', u: 30 }]} index="n" value="u" />);
    const outer = container.querySelector('[data-slot=donut-graph]')!;
    expect(ref.current).toBe(outer);
    expect(outer.id).toBe('stock');
    expect(outer.getAttribute('title')).toBe('Stock today');
    expect(outer.classList.contains('max-w-80')).toBe(true);
    expect(container.querySelectorAll('#stock')).toHaveLength(1);
  });

  it('takes a slice away from the total when its name is pressed', async () => {
    await render(<DonutGraph label="Stock" data={[{ n: 'Boots', u: 30 }, { n: 'Socks', u: 70 }]} index="n" value="u" />);
    const boots = page.getByRole('button', { name: /Boots/ });
    await userEvent.click(boots);
    await expect.element(boots).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => document.querySelectorAll('[data-slot=graph-slice]').length).toBe(1);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('walks scatter points in order of the bottom number', async () => {
    await render(<ScatterGraph label="Sales" data={[{ n: 'B', p: 20, s: 1 }, { n: 'A', p: 10, s: 2 }]} x="p" y="s" index="n" />);
    (surface().element() as HTMLElement).focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => tooltip().textContent).toContain('A');
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => tooltip().textContent).toContain('B');
  });
});

/**
 * Holds a movement at a moment of your choosing. The frames the spring asks for
 * are kept back; everything else gets its frames as usual.
 */
function holdClock() {
  const real = window.requestAnimationFrame.bind(window);
  const cancel = window.cancelAnimationFrame.bind(window);
  const held = new Map<number, FrameRequestCallback>();
  let last = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((frame) => {
    // `step` is the name of the spring's own frame in chart.tsx.
    if (frame.name !== 'step') return real(frame);
    held.set(--last, frame);
    return last;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => void (held.delete(id) || cancel(id)));
  const run = (time: number) => {
    const due = [...held.values()];
    held.clear();
    for (const frame of due) frame(time);
  };
  return {
    /** Lets the movement get about this far and holds it there. */
    async to(milliseconds: number) {
      run(performance.now() + milliseconds);
      await new Promise((resolve) => setTimeout(resolve, 50));
    },
    release() {
      vi.mocked(window.requestAnimationFrame).mockRestore();
      vi.mocked(window.cancelAnimationFrame).mockRestore();
      for (const frame of held.values()) real(frame);
    },
  };
}

const days = Array.from({ length: 30 }, (_, at) => ({ day: `2026-05-${String(at + 1).padStart(2, '0')}`, v: 20 + ((at * 7) % 11) * 5 }));
const one = [{ key: 'v', label: 'Visits' }];
const boxes = (root: Element) =>
  bars(root)
    .map((bar) => bar.getBBox())
    .map(({ x, y, width, height }) => ({ x, y, width, height }))
    .sort((a, b) => a.x - b.x || a.y - b.y);
type Box = ReturnType<typeof boxes>[number];
const expectBoxes = (seen: Box[], wanted: Box[]) => {
  expect(seen).toHaveLength(wanted.length);
  seen.forEach((box, at) => {
    for (const side of ['x', 'y', 'width', 'height'] as const) expect(Math.abs(box[side] - wanted[at]![side]), JSON.stringify({ side, at, seen, wanted })).toBeLessThan(1.5);
  });
};
/** Where a line begins and ends. */
const ends = (root: Element) => {
  const path = root.querySelector<SVGPathElement>('.recharts-line-curve')!;
  const at = (length: number) => {
    const { x, y } = path.getPointAtLength(length);
    return { x, y };
  };
  return [at(0), at(path.getTotalLength())] as const;
};

describe('a change of rows', () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    { horizontal: false, direction: 'ltr' as const },
    { horizontal: false, direction: 'rtl' as const },
    { horizontal: true, direction: 'ltr' as const },
  ])('zooms bars out and in when names stay (horizontal $horizontal, $direction)', async ({ horizontal, direction }) => {
    const graph = (rows: typeof days) => (
      <LocaleProvider locale="en-US" direction={direction}>
        <BarGraph label="Sales" data={rows} index="day" series={one} horizontal={horizontal} height={600} />
      </LocaleProvider>
    );
    // The value labels would widen a lying graph, and the plot with it: the same top value in both.
    const rows = days.map((row, at) => (at === 29 ? { ...row, v: 70 } : row));
    const week = rows.slice(-7);
    const { container, rerender } = await render(graph(week));
    await expect.poll(() => bars(container).length).toBe(7);
    await settled();
    const few = boxes(container);

    let clock = holdClock();
    await rerender(graph(rows));
    await expect.poll(() => bars(container).length).toBe(30);
    // The first frame: the seven days are where they were, the rest wait past the edge.
    const size = horizontal ? 'height' : 'width';
    const axis = horizontal ? 'y' : 'x';
    const kept = boxes(container).filter((box) => box[size] > 0 && few.some((old) => Math.abs(old[axis] - box[axis]) < 1.5));
    if (!horizontal) expectBoxes(kept, few);
    else expect(kept).toHaveLength(7);
    expect(container.querySelector('clipPath[id$="-zoom"]')).not.toBeNull();
    clock.release();
    // The last one: thirty even bars, and nothing left to cut.
    await expect.poll(() => container.querySelector('clipPath[id$="-zoom"]')).toBeNull();
    expect(Math.max(...boxes(container).map((box) => box[size]))).toBeLessThan(few[0]![size]);
    const many = boxes(container);

    // And back: the week starts where the zoomed-out chart had it, with the others still on screen.
    clock = holdClock();
    await rerender(graph(week));
    await expect.poll(() => bars(container).length).toBe(30);
    expectBoxes(boxes(container), many);
    clock.release();
    await expect.poll(() => bars(container).length).toBe(7);
    expectBoxes(boxes(container), few);
  });

  it('zooms a line through the same map', async () => {
    const graph = (rows: typeof days) => <LineGraph label="Sales" data={rows} index="day" series={one} curve="straight" />;
    const { container, rerender } = await render(graph(days.slice(-7)));
    await expect.poll(() => container.querySelector('.recharts-line-curve')).not.toBeNull();
    const [start, end] = ends(container);
    const step = (end.x - start.x) / 6;
    const clock = holdClock();
    await rerender(graph(days));
    // The whole month is drawn at the width of the week's steps, so it reaches far past the start.
    await expect.poll(() => ends(container)[0].x).toBeCloseTo(end.x - step * 29, 0);
    expect(ends(container)[1].x).toBeCloseTo(end.x, 0);
    expect(container.querySelector('.recharts-line-curve')!.closest('[clip-path$="-zoom)"]')).not.toBeNull();
    clock.release();
    await expect.poll(() => ends(container)[0].x).toBeCloseTo(start.x, 0);
    await expect.poll(() => container.querySelector('.recharts-line-curve')!.closest('[clip-path$="-zoom)"]')).toBeNull();
    // Days on their way out of a line are only points of it, never bars.
    const back = holdClock();
    await rerender(graph(days.slice(-7)));
    await expect.poll(() => ends(container)[0].x).toBeCloseTo(start.x, 0);
    expect(bars(container)).toHaveLength(0);
    back.release();
  });

  const half = (month: number, v: number) => ({ day: `2026-${String(month).padStart(2, '0')}`, v });

  it('carries each place to its new value when no name stays', async () => {
    const before = [half(1, 100), half(2, 50)];
    const after = [half(3, 25), half(4, 100)];
    const { container, rerender } = await render(<BarGraph label="Sales" data={before} index="day" series={one} />);
    await expect.poll(() => bars(container).length).toBe(2);
    const old = boxes(container);
    const clock = holdClock();
    await rerender(<BarGraph label="Sales" data={after} index="day" series={one} />);
    expectBoxes(boxes(container), old);
    clock.release();
    await expect.poll(() => boxes(container)[0]!.height).toBeCloseTo(old[0]!.height / 4, 0);
    await expect.poll(() => boxes(container)[1]!.height).toBeCloseTo(old[0]!.height, 0);
  });

  it('raises bars from the baseline when the number of rows changes too', async () => {
    const { container, rerender } = await render(<BarGraph label="Sales" data={[half(1, 100), half(2, 50)]} index="day" series={one} />);
    await expect.poll(() => bars(container).length).toBe(2);
    const clock = holdClock();
    await rerender(<BarGraph label="Sales" data={[half(3, 100), half(4, 100), half(5, 100)]} index="day" series={one} />);
    expect(bars(container)).toHaveLength(0);
    clock.release();
    await expect.poll(() => bars(container).length).toBe(3);
  });

  it('starts a line on the old line when the number of rows changes too', async () => {
    const flat = (from: number, count: number, v: number) => Array.from({ length: count }, (_, at) => half(from + at, v));
    // The second series holds the scale still.
    const two = [{ key: 'v' }, { key: 'top' }];
    const rows = (from: number, count: number, v: number) => flat(from, count, v).map((row) => ({ ...row, top: 100 }));
    const { container, rerender } = await render(<LineGraph label="Sales" data={rows(1, 2, 20)} index="day" series={two} />);
    await expect.poll(() => container.querySelector('.recharts-line-curve')).not.toBeNull();
    const [old] = ends(container);
    const clock = holdClock();
    await rerender(<LineGraph label="Sales" data={rows(3, 5, 40)} index="day" series={two} />);
    await expect.poll(() => container.querySelector('.recharts-line-curve')!.getAttribute('d')!.split('C').length).toBe(5);
    for (const end of ends(container)) expect(end.y).toBeCloseTo(old.y, 0);
    clock.release();
    await expect.poll(() => ends(container)[0].y).toBeLessThan(old.y - 20);
  });

  it('turns around from where it is when interrupted', async () => {
    const graph = (rows: typeof days) => <BarGraph label="Sales" data={rows} index="day" series={one} />;
    const week = days.slice(-7);
    const { container, rerender } = await render(graph(week));
    await expect.poll(() => bars(container).length).toBe(7);
    await settled();
    const few = boxes(container);
    const clock = holdClock();
    await rerender(graph(days));
    await clock.to(100);
    const halfway = boxes(container);
    const widest = Math.max(...halfway.map((box) => box.width));
    expect(widest).toBeLessThan(few[0]!.width);
    await rerender(graph(week));
    // Nothing on screen has jumped. Bars that are past the edge are not looked at.
    const inside = (list: Box[]) => list.filter((box) => box.x >= few[0]!.x && box.width > 0);
    const now = inside(boxes(container));
    for (const box of now) expect(inside(halfway).some((other) => Math.abs(other.x - box.x) < 6 && Math.abs(other.width - box.width) < 2)).toBe(true);
    clock.release();
    await expect.poll(() => bars(container).length).toBe(7);
    await expect.poll(() => boxes(container)[0]!.width).toBeCloseTo(few[0]!.width, 0);
  });

  it('does not travel with reduced motion', async () => {
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    try {
      const graph = (rows: typeof days) => <BarGraph label="Sales" data={rows} index="day" series={one} />;
      const { container, rerender } = await render(graph(days.slice(-7)));
      await expect.poll(() => bars(container).length).toBe(7);
      const clock = holdClock();
      await rerender(graph(days));
      await expect.poll(() => bars(container).length).toBe(30);
      expect(new Set(bars(container).map((bar) => Math.round(bar.getBBox().width))).size).toBe(1);
      expect(boxes(container)[0]!.x).toBeGreaterThan(0);
      expect(container.querySelector('[data-slot=graph-bar]')!.closest('[clip-path$="-zoom)"]')).toBeNull();
      await rerender(graph(days.slice(-7)));
      await expect.poll(() => bars(container).length).toBe(7);
      clock.release();
    } finally {
      await commands.emulateMedia({ reducedMotion: 'no-preference' });
    }
  });
});

describe('ChartContainer', () => {
  it('turns the config into colour variables and names the tooltip rows', async () => {
    const { container } = await render(
      <ChartContainer config={{ sold: { label: 'Units sold', color: 'var(--chart-2)' } }} style={{ width: 400 }}>
        <Recharts.BarChart data={[{ m: 'May', sold: 5 }]}>
          <Recharts.XAxis dataKey="m" />
          <ChartTooltip defaultIndex={0} content={<ChartTooltipContent />} />
          <Recharts.Bar dataKey="sold" fill="var(--color-sold)" isAnimationActive={false} />
        </Recharts.BarChart>
      </ChartContainer>,
    );
    await expect.element(page.getByText('Units sold')).toBeVisible();
    const box = container.querySelector('[data-slot=chart]')!;
    expect(getComputedStyle(box).getPropertyValue('--color-sold').trim()).not.toBe('');
    // Recharts writes its ticks in a fixed grey that is lost on a dark page. The theme's colour wins.
    await expect
      .poll(() => {
        const tick = container.querySelector('.recharts-cartesian-axis-tick-value');
        return tick && getComputedStyle(tick).fill !== 'rgb(102, 102, 102)';
      })
      .toBe(true);
  });
});
