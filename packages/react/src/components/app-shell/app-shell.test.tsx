import { useEffect, useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  AppShell,
  AppShellAside,
  AppShellFooter,
  AppShellHeader,
  AppShellMain,
  AppShellSidebar,
  AppShellTrigger,
  type AppShellProps,
} from './app-shell.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: AppShellProps) {
  return (
    <AppShell {...props}>
      <AppShellHeader>
        <AppShellTrigger />
        <AppShellTrigger panel="aside" />
      </AppShellHeader>
      <AppShellSidebar>
        <a href="#orders" style={{ display: 'block', padding: 8 }}>
          Orders
        </a>
      </AppShellSidebar>
      <AppShellMain>
        <h1>Orders</h1>
        <div style={{ height: 2000 }} />
      </AppShellMain>
      <AppShellAside>
        <p>Order 1042</p>
      </AppShellAside>
      <AppShellFooter>Saved</AppShellFooter>
    </AppShell>
  );
}

const sidebarButton = page.getByRole('button', { name: 'Toggle sidebar' });
const asideButton = page.getByRole('button', { name: 'Toggle details' });
const link = page.getByRole('link', { name: 'Orders' });
const width = (part: string): number => document.querySelector(`[data-slot="app-shell-${part}"]`)!.getBoundingClientRect().width;

async function wide(): Promise<void> {
  await page.viewport(1280, 720);
}

describe('AppShell', () => {
  it('has the landmarks of a page and passes axe in both modes', async () => {
    await wide();
    await render(<Example />);
    for (const role of ['banner', 'main', 'complementary', 'contentinfo'] as const) {
      await expect.element(page.getByRole(role)).toBeInTheDocument();
    }
    await expect.element(page.getByRole('complementary')).toHaveAccessibleName('Details');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('skips to the page from the first Tab', async () => {
    await wide();
    await render(<Example />);
    await userEvent.tab();
    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect.element(skip).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('main')).toHaveFocus();
  });

  it('scrolls the page without moving the frame', async () => {
    await wide();
    await render(<Example />);
    const main = page.getByRole('main').element();
    expect(main.scrollHeight).toBeGreaterThan(main.clientHeight);
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(720);
  });

  it('closes and opens each column on its own, and gives the page the room', async () => {
    await wide();
    const onSidebar = vi.fn();
    const onAside = vi.fn();
    await render(<Example onSidebarOpenChange={onSidebar} onAsideOpenChange={onAside} />);
    const before = width('main');
    await sidebarButton.click();
    await expect.element(sidebarButton).toHaveAttribute('aria-expanded', 'false');
    await settled();
    expect(width('sidebar')).toBe(0);
    expect(width('main')).toBeGreaterThan(before + 230);
    await expect.element(link).not.toBeInTheDocument();
    await asideButton.click();
    await settled();
    expect(width('aside')).toBe(0);
    await sidebarButton.click();
    await expect.element(link).toBeVisible();
    expect(onSidebar.mock.calls).toEqual([[false], [true]]);
    expect(onAside.mock.calls).toEqual([[false]]);
  });

  it('toggles from the keyboard at once, and takes focus out of what folds away', async () => {
    await wide();
    await render(<Example />);
    link.element().focus();
    await userEvent.keyboard('{Control>}b{/Control}');
    await expect.element(sidebarButton).toHaveFocus();
    await expect.element(sidebarButton).toHaveAttribute('aria-expanded', 'false');
    expect(width('sidebar')).toBe(0);
  });

  it('follows a controlled column', async () => {
    await wide();
    await render(<Example sidebarOpen={false} />);
    await sidebarButton.click();
    await expect.element(sidebarButton).toHaveAttribute('aria-expanded', 'false');
  });

  it('turns both columns into drawers on a phone, and closes on a choice', async () => {
    await page.viewport(375, 700);
    await render(<Example />);
    await expect.element(link).not.toBeInTheDocument();
    await sidebarButton.click();
    const drawer = page.getByRole('dialog', { name: 'Sidebar' });
    await expect.element(drawer).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    await link.click();
    await expect.element(drawer).not.toBeInTheDocument();
    await asideButton.click();
    await expect.element(page.getByRole('dialog', { name: 'Details' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(asideButton).toHaveFocus();
  });

  it('opens the drawer on a phone when the app opens the details, again and again', async () => {
    await page.viewport(375, 700);
    const onAside = vi.fn();
    function Details() {
      const [open, setOpen] = useState(true);
      return (
        <AppShell asideOpen={open} onAsideOpenChange={(next) => (onAside(next), setOpen(next))}>
          <AppShellMain>
            <button type="button" onClick={() => setOpen(true)}>
              Order 1042
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              Start over
            </button>
          </AppShellMain>
          <AppShellAside drawerClassName="w-full max-w-full">Sent</AppShellAside>
        </AppShell>
      );
    }
    await render(<Details />);
    const drawer = page.getByRole('dialog', { name: 'Details' });
    await expect.element(drawer).not.toBeInTheDocument();
    await page.getByRole('button', { name: 'Start over' }).click();
    for (let round = 1; round <= 2; round += 1) {
      await page.getByRole('button', { name: 'Order 1042' }).click();
      await expect.element(drawer).toBeVisible();
      await settled();
      expect(drawer.element().getBoundingClientRect().width).toBe(375);
      await userEvent.keyboard('{Escape}');
      await expect.element(drawer).not.toBeInTheDocument();
      expect(onAside).toHaveBeenCalledTimes(round);
      expect(onAside).toHaveBeenLastCalledWith(false);
    }
  });

  it('can take focus in the same moment it opens', async () => {
    await wide();
    function Details() {
      const [open, setOpen] = useState(false);
      const heading = useRef<HTMLHeadingElement>(null);
      useEffect(() => {
        if (open) heading.current?.focus();
      }, [open]);
      return (
        <AppShell asideOpen={open} onAsideOpenChange={setOpen}>
          <AppShellMain>
            <button type="button" onClick={() => setOpen(true)}>
              Order 1042
            </button>
          </AppShellMain>
          <AppShellAside>
            <h2 ref={heading} tabIndex={-1}>
              Sent
            </h2>
          </AppShellAside>
        </AppShell>
      );
    }
    await render(<Details />);
    await page.getByRole('button', { name: 'Order 1042' }).click();
    await expect.element(page.getByRole('heading', { name: 'Sent' })).toHaveFocus();
  });
});
