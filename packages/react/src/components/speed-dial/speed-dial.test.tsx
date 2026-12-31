import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { SpeedDial, SpeedDialContent, SpeedDialItem, SpeedDialTrigger } from './speed-dial.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const trigger = page.getByRole('button', { name: 'Create' });
const item = (name: string) => page.getByRole('menuitem', { name });

function Dial({ onOrder }: { onOrder?: () => void }) {
  return (
    <div style={{ padding: '200px 24px 24px 200px' }}>
      <SpeedDial>
        <SpeedDialTrigger aria-label="Create" />
        <SpeedDialContent>
          <SpeedDialItem icon="a" onClick={onOrder}>
            New order
          </SpeedDialItem>
          <SpeedDialItem icon="b">New customer</SpeedDialItem>
        </SpeedDialContent>
      </SpeedDial>
    </div>
  );
}

describe('SpeedDial', () => {
  it('opens above the button, lines the icons up with it and runs an action', async () => {
    const onOrder = vi.fn();
    await render(<Dial onOrder={onOrder} />);
    await trigger.click();
    await expect.element(item('New order')).toBeVisible();
    for (const mode of ['light', 'dark']) {
      document.documentElement.className = mode;
      expect((await findViolations()).join('\n')).toBe('');
    }
    document.documentElement.className = '';
    const button = trigger.element().getBoundingClientRect();
    const row = item('New customer').element().getBoundingClientRect();
    expect(row.bottom).toBeLessThanOrEqual(button.top);
    expect(Math.abs(row.right - button.right)).toBeLessThanOrEqual(1);
    await item('New order').click();
    expect(onOrder).toHaveBeenCalled();
    await expect.poll(() => document.querySelector('[role="menu"]')).toBeNull();
  });

  it('cuts the corners of the button on the side the actions are on', async () => {
    await render(<Dial />);
    await trigger.click();
    await expect.element(item('New order')).toBeVisible();
    await settled();
    const style = getComputedStyle(trigger.element());
    expect(style.borderTopLeftRadius).toBe('3px');
    expect(style.borderBottomLeftRadius).not.toBe('3px');
  });

  it('still counts its rows beside a ref of yours, and fits a long name on the screen', async () => {
    await page.viewport(320, 600);
    const ref = vi.fn();
    await render(
      <div style={{ position: 'fixed', right: 8, bottom: 8 }}>
        <SpeedDial defaultOpen>
          <SpeedDialTrigger aria-label="Create" />
          <SpeedDialContent ref={ref}>
            <SpeedDialItem icon="a">A new order for a customer with a very long name indeed</SpeedDialItem>
          </SpeedDialContent>
        </SpeedDial>
      </div>,
    );
    const row = page.getByRole('menuitem');
    await expect.element(row).toBeVisible();
    await settled();
    expect(ref).toHaveBeenCalled();
    expect((row.element() as HTMLElement).style.getPropertyValue('--i')).toBe('0');
    expect(row.element().getBoundingClientRect().left).toBeGreaterThanOrEqual(0);
    await page.viewport(1024, 768);
  });

  it('is a menu from the keyboard', async () => {
    await render(<Dial />);
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    await expect.element(item('New order')).toHaveFocus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.element(item('New customer')).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    await expect.element(trigger).toHaveFocus();
  });
});
