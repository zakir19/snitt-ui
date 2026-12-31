import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarTrigger } from './menubar.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const name = (text: string) => page.getByRole('menuitem', { name: text, exact: true });

function Example() {
  return (
    <Menubar aria-label="Catalogue">
      {['File', 'Edit', 'View'].map((label) => (
        <MenubarMenu key={label}>
          <MenubarTrigger>{label}</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>{`${label} first`}</MenubarItem>
            <MenubarItem>{`${label} last`}</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
      ))}
    </Menubar>
  );
}

describe('Menubar', () => {
  it('walks the bar and the menus with the keyboard and gives focus back', async () => {
    await render(<Example />);
    await userEvent.tab();
    await expect.element(name('File')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(name('View')).toHaveFocus();
    await userEvent.keyboard('{Home}{ArrowDown}');
    await expect.element(name('File first')).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect.element(name('File last')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(name('Edit first')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(name('Edit')).toHaveFocus();
  });

  it('switches at once while a menu is open', async () => {
    await render(<Example />);
    await name('File').click();
    await expect.element(name('File first')).toBeVisible();
    await name('Edit').hover();
    await expect.element(name('Edit first')).toBeVisible();
    await expect.element(page.getByRole('menu')).toHaveAttribute('data-switch', 'true');
    await expect.element(name('Edit')).toHaveAttribute('aria-expanded', 'true');
  });

  it('has a named menubar and passes axe while open, in both modes', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('menubar', { name: 'Catalogue' })).toBeVisible();
    await name('File').click();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });
});
