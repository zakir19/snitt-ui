import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from './dialog.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example(props: { onOpenChange?: (open: boolean) => void }) {
  return (
    <Dialog onOpenChange={(open) => props.onOpenChange?.(open)}>
      <DialogTrigger>Edit</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit customer</DialogTitle>
          <DialogDescription>Changes show up on new orders.</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <input aria-label="Name" />
        </DialogBody>
        <DialogFooter>
          <DialogClose>Done</DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

const trigger = page.getByRole('button', { name: 'Edit' });
const dialog = page.getByRole('dialog', { name: 'Edit customer' });

describe('Dialog', () => {
  it('opens with a name and a description, and passes axe in both modes', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog).toHaveAccessibleDescription('Changes show up on new orders.');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('keeps focus inside, closes on Escape and gives focus back', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    for (let step = 0; step < 5; step += 1) {
      await userEvent.tab();
      expect(dialog.element().contains(document.activeElement)).toBe(true);
    }
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await expect.element(trigger).toHaveFocus();
  });

  it('closes from the footer and from the corner', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await trigger.click();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    await trigger.click();
    await page.getByRole('button', { name: 'Close' }).click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(onOpenChange.mock.calls).toEqual([[true], [false], [true], [false]]);
  });

  it('is a sheet at the bottom edge on a phone, and stays on screen', async () => {
    await page.viewport(375, 640);
    await render(<Example />);
    await trigger.click();
    await settled();
    const box = dialog.element().getBoundingClientRect();
    expect(box.bottom).toBeCloseTo(640, 0);
    expect(box.width).toBeCloseTo(375, 0);
    await page.viewport(1024, 768);
  });

  it('slides up on a phone instead of being scrolled into place by focus', async () => {
    await page.viewport(375, 640);
    await render(<Example />);
    await trigger.click();
    await expect.poll(() => dialog.query()?.getAnimations().length).toBeGreaterThan(0);
    const animations = dialog.element().getAnimations();
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 0;
    }
    expect(dialog.element().getBoundingClientRect().top).toBeGreaterThan(600);
    animations.forEach((animation) => animation.finish());
    await page.viewport(1024, 768);
  });

  it('grows out of the button that opened it', async () => {
    await render(<Example />);
    const { left, top, width, height } = trigger.element().getBoundingClientRect();
    await trigger.click();
    await expect.element(dialog).toBeInTheDocument();
    const popup = dialog.element() as HTMLElement;
    const [x = 0, y = 0] = getComputedStyle(popup).transformOrigin.split(' ').map(Number.parseFloat);
    expect(popup.offsetLeft + x).toBeCloseTo(left + width / 2, -1);
    expect(popup.offsetTop + y).toBeCloseTo(top + height / 2, -1);
  });

  it('translates the close button', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ dialog: { close: 'Stäng' } }}>
        <Example />
      </LocaleProvider>,
    );
    await trigger.click();
    await expect.element(page.getByRole('button', { name: 'Stäng' })).toBeVisible();
  });

  it('gives content without a body part its space, and lets a class on it win', async () => {
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogTitle>Edit customer</DialogTitle>
          <div data-testid="loose">Fields</div>
          <div data-testid="own" className="px-1">
            Fields
          </div>
          <form>
            <div data-testid="in-form">Fields</div>
            <DialogFooter>
              <button type="submit">Save</button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>,
    );
    const start = (id: string) => getComputedStyle(page.getByTestId(id).element()).paddingInlineStart;
    await expect.element(page.getByRole('heading', { name: 'Edit customer' })).toBeVisible();
    expect(getComputedStyle(page.getByRole('heading').element()).paddingInlineStart).toBe('24px');
    expect([start('loose'), start('own'), start('in-form')]).toEqual(['24px', '4px', '24px']);
  });
});

describe('Dialog, in an app', () => {
  it('fades a phone sheet in place when less motion is asked for', async () => {
    await page.viewport(375, 640);
    await commands.emulateMedia({ reducedMotion: 'reduce' });
    await render(<Example />);
    await trigger.click();
    await expect.poll(() => dialog.query()?.getAnimations().length).toBeGreaterThan(0);
    const animations = dialog.element().getAnimations();
    for (const animation of animations) {
      animation.pause();
      animation.currentTime = 0;
    }
    expect(dialog.element().getBoundingClientRect().bottom).toBeCloseTo(640, 0);
    expect(getComputedStyle(dialog.element()).opacity).toBe('0');
    animations.forEach((animation) => animation.finish());
    await commands.emulateMedia({ reducedMotion: 'no-preference' });
    await page.viewport(1024, 768);
  });

  it('does not grow out of an old button when the app opens it', async () => {
    function Controlled() {
      const [open, setOpen] = useState(false);
      return (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger>Edit</DialogTrigger>
          <button type="button" onClick={() => setTimeout(() => setOpen(true), 0)}>
            Open later
          </button>
          <DialogContent>
            <DialogTitle>Edit customer</DialogTitle>
          </DialogContent>
        </Dialog>
      );
    }
    await render(<Controlled />);
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    expect((dialog.element() as HTMLElement).style.transformOrigin).not.toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
    await page.getByRole('button', { name: 'Open later' }).click();
    await expect.element(dialog).toBeVisible();
    expect((dialog.element() as HTMLElement).style.transformOrigin).toBe('');
  });

  it('hands a ref over once, however often it renders', async () => {
    const ref = vi.fn();
    const view = (note: string) => (
      <Dialog open>
        <DialogContent ref={ref}>
          <DialogTitle>Edit customer</DialogTitle>
          {note}
        </DialogContent>
      </Dialog>
    );
    const screen = await render(view('One'));
    await expect.element(dialog).toBeVisible();
    await screen.rerender(view('Two'));
    await expect.element(dialog).toMatchTextContent('Two');
    expect(ref).toHaveBeenCalledOnce();
  });

  it('wraps a title and a description that have no spaces', async () => {
    const long = 'Nordlund'.repeat(20);
    await render(
      <Dialog defaultOpen>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{long}</DialogTitle>
            <DialogDescription>{long}</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>,
    );
    const window_ = page.getByRole('dialog');
    await expect.element(window_).toBeVisible();
    for (const slot of ['dialog-title', 'dialog-description']) {
      const part = document.querySelector(`[data-slot="${slot}"]`)!;
      expect(part.scrollWidth).toBeLessThanOrEqual(part.clientWidth);
    }
    expect(window_.element().scrollWidth).toBeLessThanOrEqual(window_.element().clientWidth);
  });
});
