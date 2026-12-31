import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import {
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Sheet,
  type DrawerProps,
} from './drawer.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Parts() {
  return (
    <>
      <DrawerTrigger>Open</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Order 5821</DrawerTitle>
          <DrawerDescription>Waiting to be packed.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <input aria-label="Note" />
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </>
  );
}

const Example = (props: DrawerProps) => (
  <Drawer {...props}>
    <Parts />
  </Drawer>
);

const trigger = page.getByRole('button', { name: 'Open' });
const dialog = page.getByRole('dialog', { name: 'Order 5821' });
const box = () => dialog.element().getBoundingClientRect();

describe('Drawer', () => {
  it('opens with a name and description, and passes axe in both modes', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog).toHaveAccessibleDescription('Waiting to be packed.');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('closes on Escape, the cross, the footer, and gives focus back', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    for (const close of [
      () => userEvent.keyboard('{Escape}'),
      () => page.getByRole('button', { name: 'Close' }).click(),
      () => page.getByRole('button', { name: 'Done' }).click(),
    ]) {
      await trigger.click();
      await expect.element(dialog).toBeVisible();
      await settled();
      await close();
      await expect.element(dialog).not.toBeInTheDocument();
      await expect.element(trigger).toHaveFocus();
    }
    expect(onOpenChange.mock.calls.map(([open]) => open)).toEqual([true, false, true, false, true, false]);
  });

  it.each([
    ['bottom', () => expect(box().bottom).toBeCloseTo(window.innerHeight, 0)],
    ['top', () => expect(box().top).toBeCloseTo(0, 0)],
    ['inline-end', () => expect(box().right).toBeCloseTo(window.innerWidth, 0)],
    ['inline-start', () => expect(box().left).toBeCloseTo(0, 0)],
  ] as const)('rests against the %s edge', async (side, check) => {
    await render(<Example side={side} />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    check();
  });

  it('mirrors the inline sides right to left', async () => {
    document.documentElement.dir = 'rtl';
    await render(
      <LocaleProvider locale="ar">
        <Sheet>
          <Parts />
        </Sheet>
      </LocaleProvider>,
    );
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    expect(box().left).toBeCloseTo(0, 0);
    await expect.element(dialog).toHaveAttribute('data-swipe-direction', 'left');
  });

  it('moves between snap points from the grab bar, by press and by arrows', async () => {
    await render(<Example snapPoints={[0.5, 1]} />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    const handle = page.getByRole('button', { name: 'Change drawer height' });
    const low = box().top;
    await handle.click();
    await expect.poll(() => box().top).toBeLessThan(low - 100);
    handle.element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => box().top).toBeCloseTo(low, -1);
    await userEvent.keyboard('{ArrowUp}');
    await expect.poll(() => box().top).toBeLessThan(low - 100);
  });

  it('leaves the page usable when it is not modal', async () => {
    const onClick = vi.fn();
    await render(
      <>
        <button type="button" onClick={onClick}>
          In the page
        </button>
        <Example side="inline-end" modal={false} />
      </>,
    );
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    await page.getByRole('button', { name: 'In the page' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    await expect.element(dialog).toBeVisible();
  });

  it('follows a drag from the header and is put away by it', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    await userEvent.dragAndDrop(page.getByRole('heading', { name: 'Order 5821' }), document.body, {
      targetPosition: { x: window.innerWidth / 2, y: window.innerHeight - 4 },
      steps: 8,
    });
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('keeps the drawer behind docked and in sight', async () => {
    await render(
      <Drawer>
        <DrawerTrigger>Open</DrawerTrigger>
        <DrawerContent>
          <DrawerTitle>Order 5821</DrawerTitle>
          <DrawerBody>
            <p style={{ blockSize: 200 }}>Waiting to be packed.</p>
            <Drawer>
              <DrawerTrigger>Change address</DrawerTrigger>
              <DrawerContent>
                <DrawerTitle>Address</DrawerTitle>
                <DrawerBody>
                  <p style={{ blockSize: 100 }}>Storgatan 4</p>
                </DrawerBody>
              </DrawerContent>
            </Drawer>
          </DrawerBody>
        </DrawerContent>
      </Drawer>,
    );
    await trigger.click();
    await settled();
    const behind = document.querySelector<HTMLElement>('[data-slot="drawer-content"]')!;
    await page.getByRole('button', { name: 'Change address' }).click();
    await expect.element(page.getByRole('dialog', { name: 'Address' })).toBeVisible();
    await settled();
    await settled();
    const front = page.getByRole('dialog', { name: 'Address' }).element().getBoundingClientRect();
    expect(front.top - behind.getBoundingClientRect().top).toBeGreaterThan(8);
    expect(getComputedStyle(behind).clipPath).toContain('-48px');
  });

  it('translates its own buttons', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ drawer: { close: 'Stäng' } }}>
        <Example />
      </LocaleProvider>,
    );
    await trigger.click();
    await expect.element(page.getByRole('button', { name: 'Stäng' })).toBeVisible();
  });
});

describe('Drawer, snap points owned by the app', () => {
  const handle = page.getByRole('button', { name: 'Change drawer height' });

  it('tells the app when the grab bar moves it, and follows the answer', async () => {
    const onSnapPointChange = vi.fn();
    function Controlled() {
      const [point, setPoint] = useState<number | string | null>(0.5);
      return (
        <Example
          snapPoints={[0.5, 1]}
          snapPoint={point}
          onSnapPointChange={(next) => {
            onSnapPointChange(next);
            setPoint(next);
          }}
        />
      );
    }
    await render(<Controlled />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    const low = box().top;
    await handle.click();
    await expect.poll(() => box().top).toBeLessThan(low - 100);
    expect(onSnapPointChange.mock.calls).toEqual([[1]]);
    handle.element().focus();
    await userEvent.keyboard('{ArrowDown}');
    await expect.poll(() => box().top).toBeCloseTo(low, -1);
    expect(onSnapPointChange.mock.calls).toEqual([[1], [0.5]]);
  });

  it('opens at its default height again after it has been closed', async () => {
    await render(<Example snapPoints={[0.5, 1]} defaultSnapPoint={1} />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    const full = box().top;
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    await settled();
    expect(box().top).toBeCloseTo(full, -1);
  });

  it('wraps a description that has no spaces', async () => {
    await render(
      <Drawer defaultOpen>
        <DrawerContent>
          <DrawerTitle>Order 5821</DrawerTitle>
          <DrawerDescription>{'Nordlund'.repeat(20)}</DrawerDescription>
        </DrawerContent>
      </Drawer>,
    );
    await expect.element(page.getByRole('dialog')).toBeVisible();
    const part = document.querySelector('[data-slot="drawer-description"]')!;
    expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth);
  });
});
