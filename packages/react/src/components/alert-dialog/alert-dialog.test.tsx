import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  confirm,
  ConfirmProvider,
} from './alert-dialog.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

function Example({ onDelete, onOpenChange }: { onDelete?: () => unknown; onOpenChange?: (open: boolean) => void }) {
  return (
    <AlertDialog onOpenChange={(open) => onOpenChange?.(open)}>
      <AlertDialogTrigger>Delete</AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel />
          <AlertDialogAction onClick={onDelete}>Delete invoice</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function deferred() {
  let resolve!: () => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<void>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

const trigger = page.getByRole('button', { name: 'Delete', exact: true });
const dialog = page.getByRole('alertdialog', { name: 'Delete invoice?' });
const cancel = page.getByRole('button', { name: 'Cancel' });
const action = page.getByRole('button', { name: 'Delete invoice' });

describe('AlertDialog', () => {
  it('is an alert dialog with a name and description, and passes axe in both modes', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(dialog).toHaveAccessibleDescription('This cannot be undone.');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('starts on the safe choice, so Enter cancels', async () => {
    const onDelete = vi.fn();
    await render(<Example onDelete={onDelete} />);
    await trigger.click();
    await expect.element(cancel).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(dialog).not.toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
    await expect.element(trigger).toHaveFocus();
  });

  it('keeps focus on its two buttons and cancels on Escape', async () => {
    await render(<Example />);
    await trigger.click();
    await expect.element(cancel).toHaveFocus();
    await userEvent.tab();
    await expect.element(action).toHaveFocus();
    await userEvent.tab();
    expect(dialog.element().contains(document.activeElement)).toBe(true);
    await userEvent.keyboard('{Escape}');
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('does not close on a click beside it, and points at the safe choice', async () => {
    const onOpenChange = vi.fn();
    await render(<Example onOpenChange={onOpenChange} />);
    await trigger.click();
    await settled();
    await userEvent.tab();
    await expect.element(action).toHaveFocus();
    const viewport = document.querySelector<HTMLElement>('[data-slot="alert-dialog-viewport"]')!;
    await userEvent.click(viewport, { position: { x: 10, y: 10 } });
    await expect.element(dialog).toBeVisible();
    await expect.element(cancel).toHaveFocus();
    expect(onOpenChange.mock.calls).toEqual([[true]]);
  });

  it('closes at once after a plain action', async () => {
    const onDelete = vi.fn();
    await render(<Example onDelete={onDelete} />);
    await trigger.click();
    await action.click();
    await expect.element(dialog).not.toBeInTheDocument();
    expect(onDelete).toHaveBeenCalledOnce();
  });

  it('stays open while the action runs and ignores Escape and a second press', async () => {
    const work = deferred();
    const onDelete = vi.fn(() => work.promise);
    await render(<Example onDelete={onDelete} />);
    await trigger.click();
    await action.click();
    await expect.element(action).toHaveAttribute('aria-busy', 'true');
    await userEvent.keyboard('{Escape}');
    await userEvent.click(action.element(), { force: true });
    await expect.element(dialog).toBeVisible();
    await expect.element(cancel).toHaveAttribute('aria-disabled', 'true');
    expect(onDelete).toHaveBeenCalledOnce();
    work.resolve();
    await expect.element(dialog).not.toBeInTheDocument();
  });

  it('stays open and says so when the action fails, and starts clean next time', async () => {
    const work = deferred();
    await render(<Example onDelete={() => work.promise} />);
    await trigger.click();
    await action.click();
    work.reject(new Error('no'));
    await expect.element(page.getByRole('alert').filter({ hasText: 'did not work' })).toBeVisible();
    await expect.element(action).not.toHaveAttribute('aria-busy');
    expect((await findViolations()).join('\n')).toBe('');
    await cancel.click();
    await expect.element(dialog).not.toBeInTheDocument();
    await trigger.click();
    await expect.element(dialog).toBeVisible();
    expect(document.querySelector('[data-slot="alert-dialog-error"]')).toBeNull();
  });
});

describe('confirm()', () => {
  it('resolves true or false, one question at a time', async () => {
    await render(<ConfirmProvider />);
    const first = confirm({ title: 'First?', action: 'Yes first' });
    const second = confirm({ title: 'Second?', action: 'Yes second' });
    await expect.element(page.getByRole('alertdialog', { name: 'First?' })).toBeVisible();
    await page.getByRole('button', { name: 'Yes first' }).click();
    await expect(first).resolves.toBe(true);
    await expect.element(page.getByRole('alertdialog', { name: 'Second?' })).toBeVisible();
    await userEvent.keyboard('{Escape}');
    await expect(second).resolves.toBe(false);
    await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
  });

  it('waits for onConfirm before it resolves', async () => {
    const work = deferred();
    await render(<ConfirmProvider />);
    let answer: boolean | undefined;
    const asked = confirm({ title: 'Send?', action: 'Send it', onConfirm: () => work.promise }).then((value) => {
      answer = value;
    });
    await page.getByRole('button', { name: 'Send it' }).click();
    await expect.element(page.getByRole('button', { name: 'Send it' })).toHaveAttribute('aria-busy', 'true');
    expect(answer).toBeUndefined();
    work.resolve();
    await asked;
    expect(answer).toBe(true);
  });
});

describe('confirm() without a host', () => {
  it('answers no to a question when the last provider goes away', async () => {
    const screen = await render(<ConfirmProvider />);
    const asked = confirm({ title: 'Leave?', action: 'Leave' });
    await expect.element(page.getByRole('alertdialog', { name: 'Leave?' })).toBeVisible();
    await screen.unmount();
    await expect(asked).resolves.toBe(false);
  });
});

describe('AlertDialog, closed by the app', () => {
  function Controlled({ work }: { work: () => Promise<void> }) {
    const [open, setOpen] = useState(false);
    return (
      <>
        <button type="button" onClick={() => setOpen(true)}>
          Ask
        </button>
        <AlertDialog open={open} onOpenChange={setOpen}>
          <AlertDialogContent>
            <AlertDialogTitle>Delete invoice?</AlertDialogTitle>
            <AlertDialogFooter>
              <AlertDialogCancel />
              <AlertDialogAction onClick={work}>Delete invoice</AlertDialogAction>
              <button type="button" onClick={() => setOpen(false)}>
                Leave
              </button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }
  const ask = page.getByRole('button', { name: 'Ask' });
  const leave = page.getByRole('button', { name: 'Leave' });

  it('forgets an old failure', async () => {
    const work = deferred();
    await render(<Controlled work={() => work.promise} />);
    await ask.click();
    await action.click();
    work.reject(new Error('no'));
    await expect.element(page.getByText('That did not work. Try again.')).toBeVisible();
    await leave.click();
    await expect.element(dialog).not.toBeInTheDocument();
    await ask.click();
    await expect.element(dialog).toBeVisible();
    expect(document.querySelector('[data-slot="alert-dialog-error"]')).toBeNull();
  });

  it('starts clean while old work runs, and old work does not close it', async () => {
    const work = deferred();
    await render(<Controlled work={() => work.promise} />);
    await ask.click();
    await action.click();
    await leave.click();
    await expect.element(dialog).not.toBeInTheDocument();
    await ask.click();
    await expect.element(action).not.toHaveAttribute('aria-busy');
    work.resolve();
    await work.promise;
    await settled();
    await expect.element(dialog).toBeVisible();
  });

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

  it('grows a confirm() question out of the button that asked, and gives focus back', async () => {
    await render(
      <ConfirmProvider>
        <button type="button" onClick={() => void confirm({ title: 'Archive?', action: 'Archive' })}>
          Archive collection
        </button>
      </ConfirmProvider>,
    );
    const asker = page.getByRole('button', { name: 'Archive collection' });
    const question = page.getByRole('alertdialog', { name: 'Archive?' });
    // Held on to, because the page behind the question is hidden from queries.
    const button = asker.element();
    await asker.click();
    await expect.element(question).toBeVisible();
    const { left, top, width, height } = button.getBoundingClientRect();
    const popup = question.element() as HTMLElement;
    const [x = 0, y = 0] = popup.style.transformOrigin.split(' ').map(Number.parseFloat);
    expect(popup.offsetLeft + x).toBeCloseTo(left + width / 2, -1);
    expect(popup.offsetTop + y).toBeCloseTo(top + height / 2, -1);
    await userEvent.keyboard('{Escape}');
    await expect.element(question).not.toBeInTheDocument();
    await expect.element(button).toHaveFocus();
  });
});
