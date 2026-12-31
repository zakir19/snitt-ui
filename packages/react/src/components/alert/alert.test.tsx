import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import WithAction from './examples/action.tsx';
import { Alert, AlertClose, AlertDescription, AlertTitle } from './alert.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const polite = () => document.querySelector('[data-snitt-announcer=assertive]')?.textContent ?? '';

function Later() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Alert tone="destructive" open={open} onOpenChange={setOpen}>
        <AlertTitle>Not saved</AlertTitle>
        <AlertDescription>Try again.</AlertDescription>
        <AlertClose />
      </Alert>
      <button type="button" onClick={() => setOpen(true)}>
        Save
      </button>
    </>
  );
}

describe('Alert', () => {
  it('is quiet when it is there from the start', async () => {
    await render(
      <Alert>
        <AlertTitle>Draft</AlertTitle>
      </Alert>,
    );
    await expect.element(page.getByText('Draft')).toBeVisible();
    expect(document.querySelector('[data-slot=alert-panel]')!.getAnimations()).toHaveLength(0);
    expect(polite()).toBe('');
  });

  it('opens its own space later and is read out', async () => {
    await render(<Later />);
    expect(page.getByText('Not saved').query()).toBeNull();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Not saved')).toBeVisible();
    await expect.poll(polite).toContain('Not saved Try again.');
    await settled();
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('closes from the keyboard and sends focus on, not to the top', async () => {
    await render(<Later />);
    await page.getByRole('button', { name: 'Save' }).click();
    const close = page.getByRole('button', { name: 'Dismiss' });
    (close.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Save' })).toHaveFocus();
    await expect.poll(() => page.getByText('Not saved').query()).toBeNull();
  });

  it('passes over a control that cannot take focus', async () => {
    await render(
      <>
        <Alert>
          <AlertTitle>Draft</AlertTitle>
          <AlertClose />
        </Alert>
        <div inert>
          <button type="button">Hidden</button>
        </div>
        <button type="button">Next</button>
      </>,
    );
    (page.getByRole('button', { name: 'Dismiss' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('does not scroll the page when dismissed with the pointer', async () => {
    await render(
      <>
        <Alert>
          <AlertTitle>Draft</AlertTitle>
          <AlertClose />
        </Alert>
        <div style={{ height: 3000 }} />
        <button type="button">Far down</button>
      </>,
    );
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect.poll(() => page.getByText('Draft').query()).toBeNull();
    expect(window.scrollY).toBe(0);
  });

  it('keeps focus on the buttons of the action example, also once they are off', async () => {
    await render(<WithAction />);
    const order = page.getByRole('button', { name: 'Order 20 more' });
    (order.element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    await expect.element(order).toHaveFocus();
    (page.getByRole('button', { name: 'Dismiss' }).element() as HTMLElement).focus();
    await userEvent.keyboard('{Enter}');
    const again = page.getByRole('button', { name: 'Show the alert again' });
    await expect.element(again).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(again).toHaveFocus();
  });

  it('reports the change and stays when the parent says so', async () => {
    const onOpenChange = vi.fn();
    await render(
      <Alert open onOpenChange={onOpenChange}>
        <AlertTitle>Kept</AlertTitle>
        <AlertClose />
      </Alert>,
    );
    await page.getByRole('button', { name: 'Dismiss' }).click();
    expect(onOpenChange).toHaveBeenCalledWith(false);
    await expect.element(page.getByText('Kept')).toBeVisible();
  });
});
