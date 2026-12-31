import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  FloatingPanel,
  FloatingPanelArrange,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelMinimize,
  FloatingPanelTitle,
  FloatingPanelTrigger,
  type FloatingPanelProps,
} from './floating-panel.tsx';
import { edgeAt, frameOf, keepOnScreen, type Screen } from './geometry.ts';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: Partial<FloatingPanelProps>) {
  return (
    <FloatingPanel defaultLayout={{ x: 100, y: 100, width: 320, height: 300 }} {...props}>
      <FloatingPanelTrigger>Notes</FloatingPanelTrigger>
      <FloatingPanelContent>
        <FloatingPanelHeader>
          <FloatingPanelTitle>Order notes</FloatingPanelTitle>
          <FloatingPanelArrange />
          <FloatingPanelMinimize />
          <FloatingPanelClose />
        </FloatingPanelHeader>
        <FloatingPanelBody>
          <input aria-label="Note" />
        </FloatingPanelBody>
      </FloatingPanelContent>
    </FloatingPanel>
  );
}

const trigger = page.getByRole('button', { name: 'Notes', exact: true });
const panel = page.getByRole('dialog', { name: 'Order notes' });
const grip = page.getByRole('button', { name: 'Move panel' });
const box = () => panel.element().getBoundingClientRect();

async function open(): Promise<void> {
  await trigger.click();
  await expect.element(panel).toBeVisible();
  await settled();
}

function pointer(target: Element | Window, type: string, x: number, y: number): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 7, button: 0, clientX: x, clientY: y }));
}

/** Drags from the title to a point, resting before letting go so nothing is thrown. */
async function drag(x: number, y: number): Promise<void> {
  const title = page.getByText('Order notes').element();
  const from = title.getBoundingClientRect();
  pointer(title, 'pointerdown', from.x + 5, from.y + 5);
  pointer(window, 'pointermove', from.x + 40, from.y + 40);
  pointer(window, 'pointermove', x, y);
  await new Promise((resolve) => setTimeout(resolve, 80));
  pointer(window, 'pointerup', x, y);
  await settled();
}

const screen: Screen = { width: 1000, height: 800, rtl: false, compact: false, minWidth: 240, minHeight: 160 };

describe('FloatingPanel geometry', () => {
  it('keeps a panel on the screen', () => {
    expect(keepOnScreen(-500, 9000, 300, 200, screen)).toEqual({ x: 8, y: 592 });
  });

  it('docks only when the pointer is close to an edge', () => {
    expect(edgeAt(500, 400, screen)).toBe(null);
    expect(edgeAt(10, 400, screen)).toBe('left');
    expect(edgeAt(500, 790, screen)).toBe('bottom');
  });

  it('folds a low panel down to its bottom edge', () => {
    const layout = { x: 100, y: 400, width: 300, height: 300, dock: null };
    expect(frameOf(layout, screen, 40)).toMatchObject({ y: 660, height: 40 });
  });
});

describe('FloatingPanel', () => {
  it('opens as a named dialog that leaves the page usable, and closes back to its trigger', async () => {
    await render(<Example />);
    await open();
    expect((await findViolations()).join('\n')).toBe('');
    await expect.element(panel).not.toHaveAttribute('aria-modal', 'true');
    await page.getByRole('button', { name: 'Close panel' }).click();
    await expect.element(panel).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('closes on Escape from inside and stays for Escape from the page', async () => {
    await render(
      <>
        <input aria-label="Search the page" />
        <Example />
      </>,
    );
    await open();
    await page.getByRole('textbox', { name: 'Search the page' }).click();
    await userEvent.keyboard('{Escape}');
    await settled();
    await expect.element(panel).toBeVisible();
    await page.getByRole('textbox', { name: 'Note' }).click();
    await userEvent.keyboard('{Escape}');
    await expect.element(panel).not.toBeInTheDocument();
  });

  it('moves with the arrow keys, then docks when pressed into the edge, and comes off again', async () => {
    const onLayoutChange = vi.fn();
    await render(<Example onLayoutChange={onLayoutChange} />);
    await open();
    grip.element().focus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => box().x).toBeCloseTo(116, 0);
    await userEvent.keyboard('{Shift>}{ArrowLeft}{/Shift}{Shift>}{ArrowLeft}{/Shift}');
    await expect.poll(() => box().x).toBeCloseTo(8, 0);
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(panel).toHaveAttribute('data-dock', 'left');
    expect(box().x).toBeCloseTo(0, 0);
    expect(box().height).toBeCloseTo(document.documentElement.clientHeight, 0);
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(panel).not.toHaveAttribute('data-dock');
    expect(onLayoutChange).toHaveBeenLastCalledWith(expect.objectContaining({ x: 8, dock: null }));
  });

  it('resizes from the grip with the keyboard and stops at the smallest size', async () => {
    await render(<Example />);
    await open();
    page.getByRole('button', { name: 'Resize panel' }).element().focus();
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    await expect.poll(() => [box().width, box().height]).toEqual([336, 316]);
    await userEvent.keyboard('{Shift>}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}{/Shift}');
    await expect.poll(() => box().width).toBe(240);
  });

  it('drags by its header, docks at an edge and remembers it', async () => {
    localStorage.removeItem('panel-test');
    const view = await render(<Example storageKey="panel-test" />);
    await open();
    await drag(400, 300);
    await expect.poll(() => box().x).toBeGreaterThan(300);
    await drag(1, 300);
    await expect.element(panel).toHaveAttribute('data-dock', 'left');
    await view.unmount();
    await render(<Example storageKey="panel-test" />);
    await open();
    await expect.element(panel).toHaveAttribute('data-dock', 'left');
    localStorage.removeItem('panel-test');
  });

  it('carries on after a throw, and comes to rest on the screen', async () => {
    await page.viewport(1024, 768);
    await render(<Example />);
    await open();
    const title = page.getByText('Order notes').element();
    const from = title.getBoundingClientRect();
    pointer(title, 'pointerdown', from.x + 5, from.y + 5);
    for (let step = 1; step <= 4; step += 1) {
      await new Promise((resolve) => setTimeout(resolve, 16));
      pointer(window, 'pointermove', from.x + 5 + step * 30, from.y + 5);
    }
    pointer(window, 'pointerup', from.x + 125, from.y + 5);
    await settled();
    // Released 120 px along, it travels further than that.
    await expect.poll(() => box().x).toBeGreaterThan(260);
    expect(box().right).toBeLessThanOrEqual(document.documentElement.clientWidth - 8);
  });

  it('stays on screen when dragged far outside', async () => {
    await render(<Example />);
    await open();
    await drag(-600, -600);
    await expect.element(panel).toHaveAttribute('data-dock');
    expect(box().x).toBeGreaterThanOrEqual(0);
    expect(box().y).toBeGreaterThanOrEqual(0);
  });

  it('minimises to its header and restores, keeping focus on the button', async () => {
    const onMinimizedChange = vi.fn();
    await render(<Example onMinimizedChange={onMinimizedChange} />);
    await open();
    await page.getByRole('button', { name: 'Minimise panel' }).click();
    await expect.poll(() => box().height).toBeLessThan(60);
    await expect.element(page.getByRole('textbox', { name: 'Note' })).not.toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Restore panel' })).toHaveFocus();
    await page.getByRole('button', { name: 'Restore panel' }).click();
    await expect.poll(() => box().height).toBeCloseTo(300, 0);
    expect(onMinimizedChange.mock.calls).toEqual([[true], [false]]);
  });

  it('can be arranged without dragging', async () => {
    await render(<Example />);
    await open();
    await page.getByRole('button', { name: 'Arrange panel' }).click();
    await page.getByRole('menuitem', { name: 'Dock right' }).click();
    await expect.element(panel).toHaveAttribute('data-dock', 'right');
    await settled();
    expect(box().right).toBeCloseTo(document.documentElement.clientWidth, 0);
  });

  it('is a sheet on the bottom edge on a phone', async () => {
    await page.viewport(375, 640);
    await render(<Example />);
    await open();
    await expect.element(panel).toHaveAttribute('data-dock', 'bottom');
    expect(box().width).toBeCloseTo(375, 0);
    expect(box().bottom).toBeCloseTo(640, 0);
    await expect.element(grip).not.toBeInTheDocument();
    await page.viewport(1024, 768);
  });
});
