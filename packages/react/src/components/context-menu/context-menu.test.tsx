import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import BasicExample from './examples/basic.tsx';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from './context-menu.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

it('shortens a long line on a small phone, also where the system font is wide', async () => {
  await page.viewport(320, 640);
  document.documentElement.style.letterSpacing = '0.06em';
  await render(<BasicExample />);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(320);
  await page.viewport(1024, 768);
});

const Example = ({ onEdit }: { onEdit?: () => void }) => (
  <div style={{ padding: 100 }}>
    <ContextMenu>
      <ContextMenuTrigger style={{ inlineSize: 300, blockSize: 100 }}>Order 5821</ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onClick={onEdit}>Edit</ContextMenuItem>
        <ContextMenuSeparator />
        <ContextMenuItem variant="destructive">Cancel order</ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  </div>
);

const area = page.getByText('Order 5821');
const menu = page.getByRole('menu');
const edit = page.getByRole('menuitem', { name: 'Edit' });

describe('ContextMenu', () => {
  it('opens at the pointer on a right click and passes axe', async () => {
    await render(<Example />);
    await userEvent.click(area, { button: 'right', position: { x: 120, y: 40 } });
    await expect.element(menu).toBeVisible();
    await settled();
    const trigger = area.element().getBoundingClientRect();
    const box = menu.element().getBoundingClientRect();
    expect(box.left).toBeCloseTo(trigger.left + 120, -1);
    expect(box.top).toBeCloseTo(trigger.top + 40, -1);
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('opens with Shift and F10, moves with the arrows and gives focus back', async () => {
    const onEdit = vi.fn();
    await render(<Example onEdit={onEdit} />);
    await userEvent.tab();
    await expect.element(area).toHaveFocus();
    await userEvent.keyboard('{Shift>}{F10}{/Shift}');
    await expect.element(menu).toBeVisible();
    await expect.element(edit).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onEdit).toHaveBeenCalledOnce();
    await expect.element(menu).not.toBeInTheDocument();
    await expect.element(area).toHaveFocus();
    await userEvent.keyboard('{ContextMenu}');
    await expect.element(menu).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect.element(menu).not.toBeInTheDocument();
    await expect.element(area).toHaveFocus();
  });

  it('lets the area be named, which takes a role', async () => {
    await render(
      <ContextMenu>
        <ContextMenuTrigger aria-label="Order 5821, more actions">Order 5821</ContextMenuTrigger>
      </ContextMenu>,
    );
    await expect.element(page.getByRole('group', { name: 'Order 5821, more actions' })).toBeVisible();
  });

  it('opens after a long press on touch', async () => {
    await render(<Example />);
    const element = area.element();
    const { left, top } = element.getBoundingClientRect();
    const touch = new Touch({ identifier: 1, target: element, clientX: left + 50, clientY: top + 20 });
    element.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, cancelable: true, touches: [touch] }));
    await expect.element(menu).toBeVisible();
    element.dispatchEvent(new TouchEvent('touchend', { bubbles: true, touches: [] }));
  });
});
