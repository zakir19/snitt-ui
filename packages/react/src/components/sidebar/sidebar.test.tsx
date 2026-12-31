import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  Sidebar,
  SidebarContent,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarMenuSubTrigger,
  SidebarProvider,
  SidebarTrigger,
  type SidebarProviderProps,
} from './sidebar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: SidebarProviderProps & { collapsible?: 'icon' | 'offcanvas' }) {
  const { collapsible, ...rest } = props;
  return (
    <SidebarProvider {...rest}>
      <Sidebar collapsible={collapsible}>
        <SidebarContent>
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton render={<a href="#orders" />} isActive>
                Orders
              </SidebarMenuButton>
              <SidebarMenuBadge>12</SidebarMenuBadge>
            </SidebarMenuItem>
            <SidebarMenuItem defaultOpen>
              <SidebarMenuSubTrigger>Products</SidebarMenuSubTrigger>
              <SidebarMenuSub>
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton href="#jackets">Jackets</SidebarMenuSubButton>
                </SidebarMenuSubItem>
              </SidebarMenuSub>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <SidebarTrigger />
        <input aria-label="Search" />
      </SidebarInset>
    </SidebarProvider>
  );
}

const trigger = page.getByRole('button', { name: 'Toggle sidebar' });
const nav = page.getByRole('navigation', { name: 'Main' });
const orders = page.getByRole('link', { name: 'Orders' });
const products = page.getByRole('button', { name: 'Products' });
const jackets = page.getByRole('link', { name: 'Jackets' });
const column = (): HTMLElement => document.querySelector<HTMLElement>('[data-slot="sidebar"]')!;
const width = (): number => column().getBoundingClientRect().width;

describe('Sidebar', () => {
  it('marks the current page', async () => {
    await render(<Example />);
    await expect.element(orders).toHaveAttribute('aria-current', 'page');
    await expect.element(jackets).not.toHaveAttribute('aria-current');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('folds to a rail and back, and keeps every name', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await trigger.click();
    await settled();
    expect(width()).toBe(52);
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    await expect.element(orders).toBeInTheDocument();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect((await findViolations()).join('\n')).toBe('');
    await trigger.click();
    await settled();
    expect(width()).toBe(256);
  });

  it('names an entry in a tooltip only on the rail', async () => {
    await render(<Example defaultOpen={false} />);
    await orders.hover();
    await expect.element(page.getByRole('tooltip')).toHaveTextContent('Orders');
    await page.getByRole('textbox').hover();
    await expect.element(page.getByRole('tooltip')).not.toBeInTheDocument();
    await trigger.click();
    await settled();
    await orders.hover();
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(page.getByRole('tooltip').query()).toBeNull();
  });

  it('toggles with mod+b, at once', async () => {
    await render(<Example />);
    await userEvent.keyboard('{Control>}b{/Control}');
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(width()).toBe(52);
  });

  it('remembers the choice in a cookie', async () => {
    await render(<Example cookieName="test-sidebar" />);
    await trigger.click();
    expect(document.cookie).toContain('test-sidebar=false');
    await trigger.click();
    expect(document.cookie).toContain('test-sidebar=true');
    document.cookie = 'test-sidebar=; path=/; max-age=0';
  });

  it('folds a list, and marks the entry that hides the current page', async () => {
    await render(<Example />);
    await expect.element(products).toHaveAttribute('aria-expanded', 'true');
    await products.click();
    await expect.element(products).toHaveAttribute('aria-expanded', 'false');
    await expect.element(jackets).not.toBeInTheDocument();
    expect(products.element().hasAttribute('data-ink')).toBe(false);
  });

  it('hands the ink to the folded entry when the current page is inside it', async () => {
    await render(
      <SidebarProvider>
        <Sidebar>
          <SidebarContent>
            <SidebarMenu>
              <SidebarMenuItem defaultOpen>
                <SidebarMenuSubTrigger>Products</SidebarMenuSubTrigger>
                <SidebarMenuSub>
                  <SidebarMenuSubItem>
                    <SidebarMenuSubButton href="#jackets" isActive>
                      Jackets
                    </SidebarMenuSubButton>
                  </SidebarMenuSubItem>
                </SidebarMenuSub>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
      </SidebarProvider>,
    );
    await expect.element(jackets).toHaveAttribute('data-ink');
    await products.click();
    await expect.element(products).toHaveAttribute('data-ink');
    await products.click();
    await expect.element(products).not.toHaveAttribute('data-ink');
    await expect.element(jackets).toHaveAttribute('data-ink');
  });

  it('opens the column when a list is asked for on the rail', async () => {
    await render(<Example defaultOpen={false} />);
    await expect.element(jackets).not.toBeInTheDocument();
    await products.click();
    await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect.element(jackets).toBeVisible();
  });

  it('cannot be focused once it has left the page', async () => {
    await render(<Example collapsible="offcanvas" />);
    await trigger.click();
    await settled();
    expect(width()).toBe(0);
    expect(column().inert).toBe(true);
  });

  it('keeps the ink in sight while the column widens', async () => {
    await render(<Example defaultOpen={false} />);
    await settled();
    await trigger.click();
    const glider = column().querySelector<HTMLElement>('[data-slot="glider"]')!;
    // Freeze the column on its way out.
    const animations = document.getAnimations();
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 40;
    }
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    expect(width()).toBeLessThan(200);
    expect(glider.parentElement!.scrollWidth).toBeLessThanOrEqual(glider.parentElement!.clientWidth);
    for (const animation of animations) animation.finish();
  });

  it('keeps focus when the column leaves with the shortcut', async () => {
    await render(<Example collapsible="offcanvas" />);
    (orders.element() as HTMLElement).focus();
    await userEvent.keyboard('{Control>}b{/Control}');
    await expect.element(trigger).toHaveFocus();
  });

  it('steps focus up to the entry when the rail folds its list away', async () => {
    await render(<Example />);
    (jackets.element() as HTMLElement).focus();
    await userEvent.keyboard('{Control>}b{/Control}');
    await expect.element(products).toHaveFocus();
  });

  it('is a drawer on a phone that closes when a page is chosen', async () => {
    await page.viewport(375, 700);
    await render(<Example />);
    await expect.element(nav).not.toBeInTheDocument();
    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Sidebar' });
    await expect.element(drawer).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    // Folding a list is not going anywhere.
    await products.click();
    await expect.element(drawer).toBeInTheDocument();
    await orders.click();
    await expect.element(drawer).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
    await trigger.click();
    await userEvent.keyboard('{Escape}');
    await expect.element(drawer).not.toBeInTheDocument();
    await page.viewport(1024, 768);
  });
});
