import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { InfiniteScroll, type InfiniteScrollProps } from './infinite-scroll.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function List({
  fetch,
  max = 30,
  step = 5,
  ...props
}: Partial<InfiniteScrollProps> & { fetch?: () => Promise<unknown>; max?: number; step?: number }) {
  const [count, setCount] = useState(5);
  return (
    <div className="h-60 overflow-y-auto" data-testid="box">
      <InfiniteScroll
        hasMore={count < max}
        onLoadMore={async () => {
          await fetch?.();
          setCount((now) => now + step);
        }}
        margin={0}
        {...props}
      >
        <ul>
          {Array.from({ length: count }, (_, index) => (
            <li key={index} style={{ height: 40 }}>
              Item {index}
            </li>
          ))}
        </ul>
      </InfiniteScroll>
    </div>
  );
}

const items = () => document.querySelectorAll('li').length;
const said = () => document.querySelector('[data-snitt-announcer=polite]')?.textContent;
const alerted = () => document.querySelector('[data-snitt-announcer=assertive]')?.textContent;
const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

describe('InfiniteScroll', () => {
  it('fills the box, then waits until you scroll near the end', async () => {
    const fetch = vi.fn(async () => {});
    await render(<List fetch={fetch} />);
    await expect.poll(items).toBe(10);
    // The button is now below the box, so nothing more is asked for.
    await pause(200);
    expect(fetch).toHaveBeenCalledOnce();
    await expect.poll(said).toContain('5 more loaded');
    page.getByTestId('box').element().scrollTop = 1000;
    await expect.poll(items).toBe(15);
  });

  it('says one new item in the singular form', async () => {
    await render(<List auto={false} step={1} />);
    await page.getByRole('button', { name: 'Load more' }).click();
    await expect.poll(said).toContain('1 more loaded');
  });

  it('loads from the button and keeps focus on it', async () => {
    let done!: () => void;
    const fetch = vi.fn(() => new Promise<void>((resolve) => (done = resolve)));
    await render(<List auto={false} fetch={fetch} />);
    const button = page.getByRole('button', { name: 'Load more' });
    await button.click();
    await expect.element(button).toHaveAttribute('aria-busy', 'true');
    await expect.poll(said).toContain('Loading');
    expect((await findViolations()).join('\n')).toBe('');
    // A second press while it runs does nothing.
    await userEvent.keyboard('{Enter}');
    expect(fetch).toHaveBeenCalledOnce();
    done();
    await expect.poll(items).toBe(10);
    await expect.element(button).toHaveFocus();
  });

  it('shows what went wrong and tries again', async () => {
    let calls = 0;
    const fetch = async () => {
      if (calls++ === 0) throw new Error('offline');
    };
    await render(<List fetch={fetch} />);
    await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible();
    await expect.poll(alerted).toContain('Could not load more.');
    // It does not keep trying by itself.
    await pause(200);
    expect(calls).toBe(1);
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect.poll(items).toBeGreaterThan(5);
  });

  it('says when there is no more and keeps focus in place', async () => {
    await render(<List auto={false} max={10} />);
    await page.getByRole('button', { name: 'Load more' }).click();
    await expect.poll(() => document.querySelector('[data-slot=infinite-scroll-end]')?.textContent).toBe('That is everything');
    await expect.poll(() => (document.activeElement as HTMLElement).dataset.slot).toBe('infinite-scroll-footer');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('stops asking by itself when a load brings nothing', async () => {
    const fetch = vi.fn(async () => {});
    await render(<List fetch={fetch} step={0} />);
    await pause(500);
    expect(fetch).toHaveBeenCalledOnce();
    await page.getByRole('button', { name: 'Load more' }).click();
    await expect.poll(() => fetch.mock.calls.length).toBe(2);
  });

  it('can be driven by your own loading and error props', async () => {
    const load = vi.fn();
    const view = (props: Partial<InfiniteScrollProps>) => (
      <InfiniteScroll hasMore auto={false} onLoadMore={load} {...props}>
        <p>Items</p>
      </InfiniteScroll>
    );
    const screen = await render(view({}));
    await page.getByRole('button', { name: 'Load more' }).click();
    expect(load).toHaveBeenCalledOnce();
    await screen.rerender(view({ loading: true }));
    await expect.element(page.getByRole('button')).toHaveAttribute('aria-busy', 'true');
    await screen.rerender(view({ error: 'No network' }));
    await expect.element(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  });

  it('counts the first items of an empty list too', async () => {
    function Empty() {
      const [count, setCount] = useState(0);
      return (
        <InfiniteScroll auto={false} hasMore onLoadMore={async () => setCount((now) => now + 1)}>
          <ul>
            {Array.from({ length: count }, (_, index) => (
              <li key={index}>Item {index}</li>
            ))}
          </ul>
        </InfiniteScroll>
      );
    }
    await render(<Empty />);
    await page.getByRole('button', { name: 'Load more' }).click();
    await expect.poll(said).toContain('1 more loaded');
  });

  it('does not take focus back after someone has left the button', async () => {
    const view = (hasMore: boolean) => (
      <InfiniteScroll hasMore={hasMore} auto={false} onLoadMore={() => {}}>
        <p>Items</p>
      </InfiniteScroll>
    );
    const screen = await render(view(true));
    const button = page.getByRole('button', { name: 'Load more' }).element() as HTMLElement;
    button.focus();
    // What a click on plain text does.
    button.blur();
    await pause(0);
    await screen.rerender(view(false));
    expect(document.activeElement).toBe(document.body);
  });
});
