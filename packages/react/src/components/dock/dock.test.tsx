import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Dock, DockItem, DockSeparator, type DockProps } from './dock.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example({ onMail, ...props }: DockProps & { onMail?: () => void }) {
  return (
    <div style={{ padding: '80px 0' }}>
      <Dock aria-label="Apps" {...props}>
        <DockItem label="Orders" isActive isRunning />
        <DockItem label="Products" />
        <DockItem label="Mail" onClick={onMail} />
        <DockItem label="Reports" />
        <DockSeparator />
        <DockItem label="Settings" href="#settings" />
      </Dock>
    </div>
  );
}

const button = (name: string) => page.getByRole('button', { name, exact: true });
const rect = (name: string) => button(name).element().getBoundingClientRect();

function move(name: string, pointerType = 'mouse'): void {
  const box = rect(name);
  button(name)
    .element()
    .dispatchEvent(new PointerEvent('pointermove', { bubbles: true, pointerType, clientX: box.x + box.width / 2, clientY: box.y + 10 }));
}

describe('Dock', () => {
  it('is a named toolbar of named items, and marks the current one', async () => {
    await render(<Example />);
    await expect.element(page.getByRole('toolbar', { name: 'Apps' })).toBeInTheDocument();
    await expect.element(button('Orders')).toHaveAttribute('aria-current', 'true');
    await expect.element(button('Orders')).toHaveAccessibleDescription('Open');
    await expect.element(page.getByRole('link', { name: 'Settings' })).toHaveAttribute('href', '#settings');
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('grows what is under the pointer without items overlapping, and lets go', async () => {
    await render(<Example />);
    move('Mail');
    await settled();
    expect(rect('Mail').width).toBeCloseTo(72, 0);
    expect(rect('Products').width).toBeGreaterThan(48);
    expect(rect('Products').width).toBeLessThan(72);
    const names = ['Orders', 'Products', 'Mail', 'Reports'];
    for (let index = 1; index < names.length; index += 1) {
      expect(rect(names[index]!).left).toBeGreaterThan(rect(names[index - 1]!).right);
    }
    page.getByRole('toolbar').element().dispatchEvent(new PointerEvent('pointerout', { bubbles: true }));
    await expect.poll(() => rect('Mail').width).toBeCloseTo(48, 0);
  });

  it('stays still under a finger, with magnification 1 and with reduced motion', async () => {
    const view = await render(<Example />);
    move('Mail', 'touch');
    await settled();
    expect(rect('Mail').width).toBeCloseTo(48, 0);
    await view.rerender(<Example magnification={1} />);
    move('Mail');
    await settled();
    expect(rect('Mail').width).toBeCloseTo(48, 0);
    await view.rerender(<Example />);
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    move('Mail');
    await settled();
    expect(rect('Mail').width).toBeCloseTo(48, 0);
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
  });

  it('is one tab stop, moves with the arrows, grows at once and shows the name', async () => {
    const onMail = vi.fn();
    await render(<Example onMail={onMail} />);
    await userEvent.tab();
    await expect.element(button('Orders')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    await expect.element(button('Mail')).toHaveFocus();
    await expect.poll(() => rect('Mail').width).toBeCloseTo(72, 0);
    await expect.element(page.getByText('Mail', { exact: true })).toBeVisible();
    await userEvent.keyboard('{Enter}');
    expect(onMail).toHaveBeenCalledOnce();
    await userEvent.tab();
    expect(document.activeElement).toBe(document.body);
    await expect.poll(() => rect('Mail').width).toBeCloseTo(48, 0);
  });
});
