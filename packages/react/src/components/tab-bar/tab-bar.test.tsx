import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { TabBar, TabBarItem, type TabBarProps } from './tab-bar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: Omit<TabBarProps, 'children'>) {
  return (
    <TabBar defaultValue="home" {...props}>
      <TabBarItem value="home" icon={<svg aria-hidden="true" />}>
        Home
      </TabBarItem>
      <TabBarItem value="orders" icon={<svg aria-hidden="true" />} badge={3}>
        Orders
      </TabBarItem>
      <TabBarItem value="profile" icon={<svg aria-hidden="true" />} href="#profile" onClick={(event) => event.preventDefault()}>
        Profile
      </TabBarItem>
    </TabBar>
  );
}

const home = page.getByRole('button', { name: 'Home' });
const orders = page.getByRole('button', { name: /^Orders ?, 3 new$/ });
const profile = page.getByRole('link', { name: 'Profile' });
const indicator = (): HTMLElement => document.querySelector<HTMLElement>('[data-slot="tab-bar-indicator"]')!;

describe('TabBar', () => {
  it('names every tab, marks the chosen one and reads its badge', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('navigation', { name: 'Tabs' })).toBeInTheDocument();
    await expect.element(home).toHaveAttribute('aria-current', 'page');
    await expect.element(orders).not.toHaveAttribute('aria-current');
    await expect.element(profile).toHaveAttribute('href', '#profile');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('reads a badge in the plural form of its number', async () => {
    await render(
      <LocaleProvider locale="en-US" labels={{ 'tab-bar': { badge: { one: '{count} new thing', other: '{count} new things' } } }}>
        <TabBar>
          <TabBarItem value="orders" icon={<svg aria-hidden="true" />} badge={1}>
            Orders
          </TabBarItem>
          <TabBarItem value="inbox" icon={<svg aria-hidden="true" />} badge={1200}>
            Inbox
          </TabBarItem>
        </TabBar>
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('button', { name: /^Orders ?, 1 new thing$/ })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: /^Inbox ?, 1\.2K new things$/ })).toBeInTheDocument();
  });

  it('chooses with the pointer and the keyboard', async () => {
    const onValueChange = vi.fn();
    await render(<Example onValueChange={onValueChange} />);
    await orders.click();
    await expect.element(orders).toHaveAttribute('aria-current', 'page');
    await userEvent.tab();
    await expect.element(profile).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(profile).toHaveAttribute('aria-current', 'page');
    expect(onValueChange.mock.calls).toEqual([['orders'], ['profile']]);
  });

  it('follows the parent when it is controlled', async () => {
    const screen = await render(<Example value="home" />);
    await orders.click();
    await expect.element(home).toHaveAttribute('aria-current', 'page');
    await screen.rerender(<Example value="profile" />);
    await expect.element(profile).toHaveAttribute('aria-current', 'page');
  });

  it('gives the chosen tab the room, and the ink lies exactly over it', async () => {
    await page.viewport(375, 700);
    await render(<Example />);
    await orders.click();
    await settled();
    const [first, second] = [home, orders].map((tab) => tab.element().getBoundingClientRect());
    expect(second!.width).toBeGreaterThan(first!.width * 2);
    expect(first!.width).toBeGreaterThanOrEqual(44);
    expect(second!.left).toBeCloseTo(first!.right, 0);
    const copy = indicator().children[1]!.getBoundingClientRect();
    expect(copy.left).toBeCloseTo(second!.left, 0);
    expect(copy.width).toBeCloseTo(second!.width, 0);
    await page.viewport(1024, 768);
  });

  it('runs from the right in right-to-left', async () => {
    document.documentElement.dir = 'rtl';
    await render(<Example />);
    await settled();
    expect(home.element().getBoundingClientRect().left).toBeGreaterThan(profile.element().getBoundingClientRect().left);
    document.documentElement.dir = 'ltr';
  });

  it('shows no ink when nothing matches', async () => {
    await render(<Example value="elsewhere" />);
    expect(indicator()).toBeNull();
    const widths = [home, orders, profile].map((tab) => Math.round(tab.element().getBoundingClientRect().width));
    expect(new Set(widths).size).toBe(1);
  });

  it('keeps focused content clear of itself beside a ref of yours', async () => {
    const ref = vi.fn();
    await render(<Example ref={ref} />);
    const bar = page.getByRole('navigation', { name: 'Tabs' }).element() as HTMLElement;
    expect(ref).toHaveBeenCalledWith(bar);
    expect(document.documentElement.style.scrollPaddingBottom).toBe(`${bar.offsetHeight}px`);
  });

  it('goes back to the top when the chosen tab is pressed again', async () => {
    await render(
      <div data-testid="scroller" style={{ height: 200, overflowY: 'auto' }}>
        <div style={{ height: 600 }} />
        <Example />
      </div>,
    );
    const scroller = page.getByTestId('scroller').element() as HTMLElement;
    scroller.scrollTop = 300;
    await home.click();
    await expect.poll(() => scroller.scrollTop).toBe(0);
  });
});
