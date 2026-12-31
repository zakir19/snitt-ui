import { useEffect } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations, settled } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import { toast, Toaster } from './toast.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const items = () => [...document.querySelectorAll<HTMLElement>('[data-slot=toast]:not([data-ending-style])')];
const region = page.getByRole('region', { name: 'Notifications' });
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

afterEach(async () => {
  toast.dismiss();
  await expect.poll(() => document.querySelectorAll('[data-slot=toast]').length).toBe(0);
  await userEvent.unhover(document.body);
});

describe('Toast', () => {
  it('shows a title and a description, and names the toast with them', async () => {
    await render(<Toaster />);
    toast.success('Order saved', { description: 'Order 1042.' });
    const dialog = page.getByRole('dialog', { name: 'Order saved' });
    await expect.element(dialog).toHaveAccessibleDescription('Order 1042.');
    await expect.element(region).toBeInTheDocument();
  });

  it('leaves by itself, but stays for an error or an action', async () => {
    await render(<Toaster duration={150} />);
    toast('Draft kept');
    toast.error('Payment failed');
    toast('Customer archived', { action: { label: 'Undo' } });
    await expect.poll(() => items().length).toBe(2);
    await sleep(300);
    expect(items().map((item) => item.textContent)).toEqual([
      expect.stringContaining('Customer archived'),
      expect.stringContaining('Payment failed'),
    ]);
  });

  it('stops the clock under the pointer', async () => {
    // Long enough for the toast to arrive and hold still under the pointer first.
    await render(<Toaster duration={1500} />);
    toast('Draft kept');
    await expect.poll(() => items().length).toBe(1);
    await settled();
    await userEvent.hover(items()[0]!);
    await sleep(2200);
    expect(items()).toHaveLength(1);
    await userEvent.unhover(items()[0]!);
    await expect.poll(() => items().length, { timeout: 4000 }).toBe(0);
  });

  it('fans out on hover and joins the pieces', async () => {
    await render(<Toaster />);
    toast('One');
    toast('Two');
    toast('Three');
    await expect.poll(() => items().length).toBe(3);
    await settled();
    const tops = () => items().map((item) => Math.round(item.getBoundingClientRect().top));
    const folded = tops();
    await userEvent.hover(items()[0]!);
    await expect.poll(() => items()[1]!.hasAttribute('data-expanded')).toBe(true);
    await settled();
    expect(tops()[2]!).toBeLessThan(folded[2]! - 40);
    const [front, middle, back] = items();
    const radius = (item: HTMLElement) => Number.parseFloat(getComputedStyle(item).borderTopLeftRadius);
    await expect.poll(() => radius(front!)).toBeLessThan(5);
    expect(radius(middle!)).toBeLessThan(5);
    expect(radius(back!)).toBeGreaterThan(8);
  });

  it('runs the action and closes, unless the action says to stay', async () => {
    const onClick = vi.fn();
    const onDismiss = vi.fn();
    await render(<Toaster />);
    toast('Customer archived', { action: { label: 'Undo', onClick }, onDismiss });
    await page.getByRole('button', { name: 'Undo' }).click();
    expect(onClick).toHaveBeenCalledOnce();
    await expect.poll(() => items().length).toBe(0);
    expect(onDismiss).toHaveBeenCalledOnce();

    toast('Sync paused', { action: { label: 'Retry', onClick: (event) => event.preventDefault() } });
    await page.getByRole('button', { name: 'Retry' }).click();
    await sleep(100);
    expect(items()).toHaveLength(1);
  });

  it('turns one toast from loading into the result', async () => {
    await render(<Toaster />);
    let finish: (value: string) => void = () => undefined;
    const work = toast.promise(new Promise<string>((resolve) => (finish = resolve)), {
      loading: 'Sending invoice',
      success: (to) => `Sent to ${to}`,
      error: 'Not sent',
    });
    await expect.element(page.getByText('Sending invoice')).toBeInTheDocument();
    const node = items()[0]!;
    expect(node.querySelector('[data-slot=status-icon]')?.getAttribute('data-status')).toBe('pending');
    finish('Noor');
    await expect.element(page.getByText('Sent to Noor')).toBeInTheDocument();
    expect(items()).toEqual([node]);
    expect(node.querySelector('[data-slot=status-icon]')?.getAttribute('data-status')).toBe('success');
    await expect(work).resolves.toBe('Noor');
  });

  it('shows the error when the promise rejects, keeps it and still rejects for the caller', async () => {
    await render(<Toaster duration={100} />);
    const work = toast.promise(Promise.reject(new Error('offline')), {
      loading: 'Sending',
      success: 'Sent',
      error: (error) => ({ title: 'Not sent', description: (error as Error).message }),
    });
    await expect(work).rejects.toThrow('offline');
    await expect.element(page.getByRole('alertdialog', { name: 'Not sent', includeHidden: true })).toBeInTheDocument();
    await sleep(250);
    expect(items()).toHaveLength(1);
  });

  it('updates a toast with the same id instead of adding one', async () => {
    await render(<Toaster />);
    toast('Saving', { id: 'save' });
    toast('Saving again', { id: 'save' });
    await expect.element(page.getByText('Saving again')).toBeInTheDocument();
    expect(items()).toHaveLength(1);
  });

  it('keeps a message sent on the first render, before the Toaster was listening', async () => {
    function OnMount({ text }: { text: string }) {
      useEffect(() => {
        toast(text, { id: text });
      }, [text]);
      return null;
    }
    await render(
      <>
        <OnMount text="Signed in" />
        <Toaster />
        <OnMount text="Order saved" />
      </>,
    );
    await expect.poll(() => items().length).toBe(2);
  });

  it('keeps the words of older toasts hidden while the whole stack leaves', async () => {
    await render(<Toaster />);
    toast('One');
    toast('Two');
    await expect.poll(() => items().length).toBe(2);
    await settled();
    const face = items()[1]!.querySelector<HTMLElement>('[data-slot=toast-face]')!;
    expect(getComputedStyle(face).opacity).toBe('0');
    toast.dismiss();
    await expect.poll(() => face.closest('[data-slot=toast]')!.hasAttribute('data-ending-style')).toBe(true);
    expect(face.getAnimations()).toHaveLength(0);
    expect(getComputedStyle(face).opacity).toBe('0');
  });

  it('reaches the stack with F6, closes with Escape and gives focus back', async () => {
    await render(
      <>
        <button type="button">Here</button>
        <Toaster />
      </>,
    );
    const here = page.getByRole('button', { name: 'Here' });
    await here.click();
    toast('Order saved');
    await expect.poll(() => items().length).toBe(1);
    await expect.element(here).toHaveFocus();
    await userEvent.keyboard('{F6}');
    await expect.element(region).toHaveFocus();
    await userEvent.tab();
    await expect.poll(() => document.activeElement?.getAttribute('data-slot')).toBe('toast');
    expect((await findViolations()).join('\n')).toBe('');
    document.documentElement.className = 'dark';
    expect((await findViolations()).join('\n')).toBe('');
    await userEvent.keyboard('{Escape}');
    await expect.poll(() => items().length).toBe(0);
    await expect.element(here).toHaveFocus();
  });

  it('shows a message once with two toasters on the page', async () => {
    await render(
      <>
        <Toaster />
        <Toaster position="top-start" />
      </>,
    );
    toast('Parcel booked');
    await expect.poll(() => items().length).toBe(1);
    expect(items()[0]!.dataset.side).toBe('top');
  });

  it('translates its own words', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ toast: { notifications: 'Aviseringar', close: 'Stäng' } }}>
        <Toaster />
      </LocaleProvider>,
    );
    toast('Sparad');
    await expect.element(page.getByRole('region', { name: 'Aviseringar' })).toBeInTheDocument();
    await expect.element(page.getByRole('button', { name: 'Stäng', includeHidden: true })).toBeInTheDocument();
  });
});
