import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from './dropdown-menu.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const trigger = page.getByRole('button', { name: 'Actions' });
const item = (name: string) => page.getByRole('menuitem', { name });

function Example({ onSelect }: { onSelect?: (name: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuItem onClick={() => onSelect?.('rename')}>Rename</DropdownMenuItem>
        <DropdownMenuItem shortcut="mod+d">Duplicate</DropdownMenuItem>
        <DropdownMenuItem disabled onClick={() => onSelect?.('print')}>
          Print
        </DropdownMenuItem>
        <DropdownMenuCheckboxItem defaultChecked>Show notes</DropdownMenuCheckboxItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>Export</DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem>PDF</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem variant="destructive">Delete</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

describe('DropdownMenu', () => {
  it('passes axe while open, in both modes', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(page.getByRole('menu')).toBeVisible();
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('opens from the keyboard, runs an action and gives focus back', async () => {
    const onSelect = vi.fn();
    await render(<Example onSelect={onSelect} />);
    await userEvent.tab();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(item('Rename')).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSelect).toHaveBeenCalledWith('rename');
    await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('jumps to a row by typing, and opens a submenu with the arrow keys', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(item('Rename')).toHaveFocus();
    await userEvent.keyboard('ex');
    await expect.element(item('Export')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(item('PDF')).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(item('Export')).toHaveFocus();
  });

  it('keeps the menu open when a setting changes', async () => {
    await render(<Example />);
    await trigger.click();
    const notes = page.getByRole('menuitemcheckbox', { name: 'Show notes' });
    await expect.element(notes).toHaveAttribute('aria-checked', 'true');
    await notes.click();
    await expect.element(notes).toHaveAttribute('aria-checked', 'false');
    await expect.element(page.getByRole('menu')).toBeVisible();
  });

  it('does nothing for a disabled row', async () => {
    const onSelect = vi.fn();
    await render(<Example onSelect={onSelect} />);
    await trigger.click();
    (item('Print').element() as HTMLElement).click();
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('exposes the shortcut to assistive technology once, not as loose text', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(item('Duplicate')).toHaveAttribute('aria-keyshortcuts', 'Control+D');
    await expect.element(item('Duplicate')).toHaveAccessibleName('Duplicate');
  });

  it('reads extra text a person puts in a row, such as a count', async () => {
    await render(
      <DropdownMenu defaultOpen>
        <DropdownMenuTrigger>Actions</DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuItem>
            Unpaid <DropdownMenuShortcut>12</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>,
    );
    await expect.element(page.getByRole('menuitem')).toHaveAccessibleName('Unpaid 12');
  });

  it('draws the highlight with the corners of a row, not of a chosen part', async () => {
    await render(<Example />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(item('Rename')).toHaveFocus();
    const glider = document.querySelector('[data-slot=glider]')!;
    expect(getComputedStyle(glider).borderTopLeftRadius).toBe(getComputedStyle(item('Rename').element()).borderTopLeftRadius);
  });
});
