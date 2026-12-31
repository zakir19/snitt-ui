import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  Navbar,
  NavbarActions,
  NavbarBrand,
  NavbarContent,
  NavbarItem,
  NavbarMenu,
  NavbarMenuToggle,
  type NavbarProps,
} from './navbar.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../popover/popover.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: NavbarProps) {
  return (
    <div data-testid="scroller" style={{ height: 300, overflowY: 'auto' }}>
      <Navbar {...props}>
        <NavbarBrand href="#home">Nordlund</NavbarBrand>
        <NavbarContent>
          <NavbarItem href="#jackets" isActive>
            Jackets
          </NavbarItem>
          <NavbarItem href="#packs">Packs</NavbarItem>
        </NavbarContent>
        <NavbarActions>
          <NavbarMenuToggle />
        </NavbarActions>
        <NavbarMenu>
          <NavbarItem href="#jackets" isActive>
            Jackets
          </NavbarItem>
          <NavbarItem href="#packs">Packs</NavbarItem>
        </NavbarMenu>
      </Navbar>
      <div style={{ height: 2000 }} />
    </div>
  );
}

const scroller = (): HTMLElement => page.getByTestId('scroller').element() as HTMLElement;
const header = (): HTMLElement => document.querySelector<HTMLElement>('[data-slot="navbar"]')!;
const toggle = page.getByRole('button', { name: 'Menu' });
const nav = page.getByRole('navigation', { name: 'Main' });
const packs = page.getByRole('link', { name: 'Packs' });

describe('Navbar', () => {
  it('marks the current page', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('link', { name: 'Jackets' })).toHaveAttribute('aria-current', 'page');
    await expect.element(packs).not.toHaveAttribute('aria-current');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('comes loose once the page has moved', async () => {
    await render(<Example />);
    expect(header().hasAttribute('data-scrolled')).toBe(false);
    scroller().scrollTop = 40;
    await expect.poll(() => header().hasAttribute('data-scrolled')).toBe(true);
    scroller().scrollTop = 0;
    await expect.poll(() => header().hasAttribute('data-scrolled')).toBe(false);
  });

  it('leaves on the way down and returns on the way up and on focus', async () => {
    await render(<Example hideOnScroll />);
    scroller().scrollTop = 400;
    await expect.poll(() => header().hasAttribute('data-hidden')).toBe(true);
    scroller().scrollTop = 300;
    await expect.poll(() => header().hasAttribute('data-hidden')).toBe(false);
    scroller().scrollTop = 500;
    await expect.poll(() => header().hasAttribute('data-hidden')).toBe(true);
    (page.getByRole('link', { name: 'Nordlund' }).element() as HTMLElement).focus({ preventScroll: true });
    await expect.poll(() => header().hasAttribute('data-hidden')).toBe(false);
  });

  it('keeps scrolled content out from under itself, and cleans up', async () => {
    const { unmount } = await render(<Example />);
    const box = scroller();
    expect(box.style.scrollPaddingTop).toBe('64px');
    await unmount();
    expect(box.style.scrollPaddingTop).toBe('');
  });

  it('opens a menu of links on a phone and closes it with Escape', async () => {
    await page.viewport(375, 700);
    const onMenuOpenChange = vi.fn();
    await render(<Example onMenuOpenChange={onMenuOpenChange} />);
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect.element(nav).not.toBeInTheDocument();
    await toggle.click();
    await expect.element(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect.element(nav).toBeVisible();
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.tab();
    await userEvent.keyboard('{Escape}');
    await expect.element(nav).not.toBeInTheDocument();
    await expect.element(toggle).toHaveFocus();
    expect(onMenuOpenChange.mock.calls).toEqual([[true], [false]]);
    await page.viewport(1024, 768);
  });

  it('keeps its own behaviour beside a ref of yours', async () => {
    const ref = vi.fn();
    await render(<Example ref={ref} />);
    expect(ref).toHaveBeenCalledWith(header());
    scroller().scrollTop = 40;
    await expect.poll(() => header().hasAttribute('data-scrolled')).toBe(true);
  });

  it('keeps focus on its button when a page is chosen with the keyboard', async () => {
    await page.viewport(375, 700);
    await render(<Example />);
    await toggle.click();
    (packs.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(nav).not.toBeInTheDocument();
    await expect.element(toggle).toHaveFocus();
    await page.viewport(1024, 768);
  });

  it('closes the menu when focus moves on past it, and when the screen grows wide', async () => {
    await page.viewport(375, 700);
    const onMenuOpenChange = vi.fn();
    await render(
      <>
        <Example onMenuOpenChange={onMenuOpenChange} />
        <button type="button">After</button>
      </>,
    );
    await toggle.click();
    (page.getByRole('button', { name: 'After' }).element() as HTMLElement).focus();
    await expect.element(nav).not.toBeInTheDocument();
    await toggle.click();
    await expect.element(nav).toBeVisible();
    await page.viewport(1024, 768);
    await expect.poll(() => onMenuOpenChange.mock.calls.at(-1)).toEqual([false]);
  });

  it('stays open while something opened from the menu is used', async () => {
    await page.viewport(375, 700);
    await render(
      <Navbar>
        <NavbarActions>
          <NavbarMenuToggle />
        </NavbarActions>
        <NavbarMenu>
          <li>
            <Popover>
              <PopoverTrigger>Language</PopoverTrigger>
              <PopoverContent aria-label="Languages">
                <button type="button">Svenska</button>
              </PopoverContent>
            </Popover>
          </li>
        </NavbarMenu>
      </Navbar>,
    );
    await toggle.click();
    await page.getByRole('button', { name: 'Language' }).click();
    await page.getByRole('button', { name: 'Svenska' }).click();
    await expect.element(nav).toBeInTheDocument();
    await page.viewport(1024, 768);
  });

  it('closes the menu when a page is chosen or something else is pressed', async () => {
    await page.viewport(375, 700);
    await render(<Example />);
    await toggle.click();
    await packs.click();
    await expect.element(nav).not.toBeInTheDocument();
    await toggle.click();
    await expect.element(nav).toBeVisible();
    scroller().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    await expect.element(nav).not.toBeInTheDocument();
    await page.viewport(1024, 768);
  });
});
