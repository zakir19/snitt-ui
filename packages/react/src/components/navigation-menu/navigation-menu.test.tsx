import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from './navigation-menu.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const button = (name: string) => page.getByRole('button', { name, exact: true });
const link = (name: string) => page.getByRole('link', { name, exact: true });

function Example() {
  return (
    <NavigationMenu aria-label="Main">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Shop</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#jackets">Jackets</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuTrigger>Guides</NavigationMenuTrigger>
          <NavigationMenuContent>
            <NavigationMenuLink href="#care">Care</NavigationMenuLink>
          </NavigationMenuContent>
        </NavigationMenuItem>
        <NavigationMenuItem>
          <NavigationMenuLink href="#repairs" active>
            Repairs
          </NavigationMenuLink>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  );
}

describe('NavigationMenu', () => {
  it('opens from the keyboard, moves into the panel and returns on Escape', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.element(button('Shop')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(button('Guides')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}{Enter}');
    await expect.element(button('Shop')).toHaveAttribute('aria-expanded', 'true');
    await userEvent.tab();
    await expect.element(link('Jackets')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(button('Shop')).toHaveFocus();
    await expect.element(link('Jackets')).not.toBeInTheDocument();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(link('Jackets')).toHaveFocus();
  });

  it('changes section, and closes when a link is chosen', async () => {
    await render(<Example />);
    await button('Shop').click();
    await expect.element(link('Jackets')).toBeVisible();
    await button('Guides').click();
    await expect.element(link('Care')).toBeVisible();
    await link('Care').click();
    await expect.element(link('Care')).not.toBeInTheDocument();
  });

  it('closes when the open section name is tapped again', async () => {
    await render(<Example />);
    const tap = (element: Element) => {
      element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'touch' }));
      element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerType: 'touch' }));
      element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerType: 'touch' }));
      element.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    };
    tap(button('Shop').element());
    await expect.element(link('Jackets')).toBeVisible();
    tap(button('Shop').element());
    await expect.element(button('Shop')).toHaveAttribute('aria-expanded', 'false');
  });

  it('moves from a section name to a link in the bar with the arrows', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.element(link('Repairs')).toHaveFocus();
  });

  it('marks the current page, uses links rather than menu roles, and passes axe open', async () => {
    await render(<Example />);
    await expect.element(link('Repairs')).toHaveAttribute('aria-current', 'page');
    await button('Shop').click();
    await expect.element(link('Jackets')).toBeVisible();
    expect(document.querySelector('[role^="menu"]')).toBeNull();
    // Base UI's focus guards are hidden on purpose and pass focus straight on. axe
    // cannot know that, so they sit out of the audit.
    for (const guard of document.querySelectorAll('[data-base-ui-focus-guard]')) guard.setAttribute('tabindex', '-1');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });
});
