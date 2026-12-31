import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { VirtualList, type VirtualListProps } from './virtual-list.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

interface Line {
  id: number;
  day: string;
}

const lines = (from: number, to: number): Line[] =>
  Array.from({ length: to - from }, (_, at) => ({ id: from + at, day: `Day ${Math.floor((from + at) / 20)}` }));

function List(props: Partial<VirtualListProps<Line>>) {
  return (
    <VirtualList aria-label="Lines" items={lines(0, 1000)} getKey={(line) => line.id} itemSize={40} className="h-60" {...props}>
      {(line) => <p>Line {line.id}</p>}
    </VirtualList>
  );
}

const box = () => document.querySelector<HTMLElement>('[data-slot=virtual-list-viewport]')!;
const item = (key: number) => document.querySelector<HTMLElement>(`[data-key="${key}"]`);
const focused = () => (document.activeElement as HTMLElement).dataset.key;
const fromTop = (key: number) => Math.round(item(key)!.getBoundingClientRect().top - box().getBoundingClientRect().top);
const latest = () => document.querySelector<HTMLElement>('[data-slot=virtual-list-latest]')!;

describe('VirtualList', () => {
  it('draws only what is near the view and says where each item sits', async () => {
    await render(<List />);
    await expect.element(page.getByRole('list', { name: 'Lines' })).toBeVisible();
    await expect.poll(() => document.querySelectorAll('[role=listitem]').length).toBeLessThan(30);
    expect(item(0)!.getAttribute('aria-setsize')).toBe('1000');
    expect(item(3)!.getAttribute('aria-posinset')).toBe('4');
  });

  it('has one tab stop, moves with the keys and keeps focus while you scroll', async () => {
    await render(
      <>
        <button>before</button>
        <List />
        <button>after</button>
      </>,
    );
    await page.getByRole('button', { name: 'before' }).click();
    await userEvent.keyboard('{Tab}');
    // The box itself scrolls, so some browsers give it a stop of its own.
    if (document.activeElement === box()) await userEvent.keyboard('{Tab}');
    expect(focused()).toBe('0');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowUp}');
    expect(focused()).toBe('1');
    await userEvent.keyboard('{PageDown}');
    expect(focused()).toBe('6');
    await userEvent.keyboard('{End}');
    await expect.poll(focused).toBe('999');
    await userEvent.keyboard('{Home}');
    await expect.poll(focused).toBe('0');
    box().scrollTop = 20_000;
    await expect.poll(() => item(500)).not.toBeNull();
    expect(focused()).toBe('0');
  });

  it('measures rows that have their own height', async () => {
    await render(
      <VirtualList aria-label="Tall" items={lines(0, 50)} getKey={(line) => line.id} className="h-60">
        {(line) => <p style={{ height: line.id % 2 ? 80 : 30 }}>Line {line.id}</p>}
      </VirtualList>,
    );
    await expect.poll(() => item(2) && fromTop(2)).toBe(110);
  });

  it('keeps what you are reading in place when items are added above', async () => {
    function Older() {
      const [from, setFrom] = useState(100);
      return (
        <>
          <button onClick={() => setFrom(50)}>older</button>
          <List items={lines(from, 200)} />
        </>
      );
    }
    await render(<Older />);
    box().scrollTop = 410;
    await expect.poll(() => item(110)).not.toBeNull();
    const was = fromTop(110);
    await page.getByRole('button', { name: 'older' }).click();
    await expect.poll(() => box().scrollTop).toBe(2410);
    expect(fromTop(110)).toBe(was);
  });

  it('follows new items at the end, and offers the way back when you have left', async () => {
    function Log() {
      const [count, setCount] = useState(100);
      return (
        <>
          <button onClick={() => setCount((now) => now + 1)}>add</button>
          <List items={lines(0, count)} follow />
        </>
      );
    }
    await render(<Log />);
    await expect.poll(() => item(99)).not.toBeNull();
    await expect.poll(() => latest().dataset.hidden).toBe('');
    await expect.poll(() => box().scrollHeight - box().scrollTop - box().clientHeight).toBeLessThan(2);
    await page.getByRole('button', { name: 'add' }).click();
    await expect.poll(() => box().scrollHeight - box().scrollTop - box().clientHeight).toBeLessThan(2);

    box().scrollTop = 0;
    await expect.element(page.getByRole('button', { name: 'Jump to latest' })).toBeVisible();
    await page.getByRole('button', { name: 'add' }).click();
    await expect.element(page.getByRole('button', { name: '1 new' })).toBeVisible();
    await page.getByRole('button', { name: 'add' }).click();
    await expect.element(page.getByRole('button', { name: '2 new' })).toBeVisible();
    expect(box().scrollTop).toBe(0);
    await expect.poll(() => document.querySelector('[data-snitt-announcer=polite]')?.textContent).toContain('2 new');

    await page.getByRole('button', { name: '2 new' }).click();
    await expect.poll(focused).toBe('102');
    await expect.poll(() => latest().dataset.hidden).toBe('');
  });

  it('holds the group name at the top and lets the next one push it off', async () => {
    await render(<List groupBy={(line) => line.day} />);
    const headings = () => [...document.querySelectorAll<HTMLElement>('[data-slot=virtual-list-heading]')];
    box().scrollTop = 400;
    await expect.poll(() => headings()[0]!.parentElement!.hasAttribute('data-stuck')).toBe(true);
    expect(Math.round(headings()[0]!.getBoundingClientRect().top - box().getBoundingClientRect().top)).toBe(0);
    // Day 0 ends at 32 + 20 × 40 pixels, and its name leaves with it.
    box().scrollTop = 816;
    await expect.poll(() => Math.round(headings()[0]!.getBoundingClientRect().top - box().getBoundingClientRect().top)).toBe(-16);
  });

  it('asks for more once at each edge', async () => {
    const onStartReached = vi.fn();
    const onEndReached = vi.fn();
    await render(<List items={lines(0, 40)} onStartReached={onStartReached} onEndReached={onEndReached} />);
    await expect.poll(() => onStartReached.mock.calls.length).toBe(1);
    expect(onEndReached).not.toHaveBeenCalled();
    box().scrollTop = 5000;
    await expect.poll(() => onEndReached.mock.calls.length).toBe(1);
    box().scrollTop = 0;
    box().scrollTop = 5000;
    expect(onEndReached).toHaveBeenCalledOnce();
  });

  it('does not ask for older items just because a following list is opening', async () => {
    const onStartReached = vi.fn();
    await render(<List items={lines(0, 100)} follow onStartReached={onStartReached} />);
    await expect.poll(() => item(99)).not.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(onStartReached).not.toHaveBeenCalled();
    box().scrollTop = 0;
    await expect.poll(() => onStartReached.mock.calls.length).toBe(1);
  });

  it('shows what you give it when there is nothing', async () => {
    await render(<List items={[]} empty="No lines yet" />);
    await expect.element(page.getByText('No lines yet')).toBeVisible();
  });

  it('keeps its tab stop when you scroll before using the keys', async () => {
    await render(<List />);
    await expect.poll(() => item(0)).not.toBeNull();
    box().scrollTop = 20_000;
    await expect.poll(() => item(500)).not.toBeNull();
    expect(item(0)?.tabIndex).toBe(0);
  });

  it('says which group an item is in, and reads the headings only once', async () => {
    await render(<List groupBy={(line) => line.day} />);
    await expect.poll(() => item(0)).not.toBeNull();
    await expect.element(page.getByRole('listitem').first()).toHaveAccessibleDescription('Day 0');
    for (const group of document.querySelectorAll('[data-slot=virtual-list-group]')) {
      expect(group.getAttribute('aria-hidden')).toBe('true');
    }
  });

  it('calls onScroll when the list scrolls', async () => {
    const onScroll = vi.fn();
    await render(<List onScroll={onScroll} />);
    box().scrollTop = 400;
    await expect.poll(() => onScroll.mock.calls.length).toBeGreaterThan(0);
  });

  it('hands focus to the last item when the button leaves by itself', async () => {
    await render(<List items={lines(0, 100)} follow />);
    await expect.poll(() => item(99)).not.toBeNull();
    box().scrollTop = 0;
    await expect.element(page.getByRole('button', { name: 'Jump to latest' })).toBeVisible();
    latest().focus();
    box().scrollTop = 100_000;
    await expect.poll(focused).toBe('99');
  });

  it('keeps its name when there is nothing in it', async () => {
    await render(<List items={[]} empty="No lines yet" />);
    await expect.element(page.getByRole('group', { name: 'Lines' })).toMatchTextContent('No lines yet');
  });
});
