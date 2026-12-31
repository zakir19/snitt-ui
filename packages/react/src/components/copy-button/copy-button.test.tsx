import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { CopyButton, CopyField } from './copy-button.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const allow = () => vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
const refuse = () => vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('no'));
const announced = (priority = 'polite') => document.querySelector(`[data-snitt-announcer="${priority}"]`)?.textContent;

afterEach(() => vi.restoreAllMocks());

describe('CopyButton', () => {
  it('copies by pointer and keyboard, says so and goes back', async () => {
    const write = allow();
    const onCopied = vi.fn();
    await render(<CopyButton value="NL-1042" timeout={150} onCopied={onCopied} />);
    const button = page.getByRole('button');
    await button.click();
    await expect.element(button).toHaveAccessibleName('Copied');
    expect(write).toHaveBeenCalledWith('NL-1042');
    expect(announced()).toContain('Copied');
    expect(onCopied).toHaveBeenCalledWith(true);
    await expect.element(button).toHaveAccessibleName('Copy');
    await userEvent.keyboard('{Enter}');
    await expect.element(button).toHaveAccessibleName('Copied');
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('says when the browser refuses', async () => {
    refuse();
    await render(<CopyButton value="x" />);
    await page.getByRole('button').click();
    await expect.element(page.getByRole('button')).toHaveAccessibleName('Copy failed');
    expect(announced('assertive')).toContain('Copy failed');
  });

  it('keeps its name when it is only an icon', async () => {
    allow();
    await render(<CopyButton value="x" size="icon" aria-label="Copy order number" />);
    const button = page.getByRole('button', { name: 'Copy order number' });
    await button.click();
    await expect.element(button).toHaveAttribute('data-status', 'copied');
  });
});

describe('CopyField', () => {
  it('takes its label from a Field, is read-only and selects on focus', async () => {
    await render(
      <Field>
        <FieldLabel>Link</FieldLabel>
        <CopyField value="https://nordlund.example/r/1" />
      </Field>,
    );
    const input = page.getByRole('textbox', { name: 'Link' });
    await expect.element(input).toHaveAttribute('readonly');
    await userEvent.tab();
    const element = input.element() as HTMLInputElement;
    expect(element.selectionEnd! - element.selectionStart!).toBe(element.value.length);
  });

  it('hides a secret but copies the real value', async () => {
    const write = allow();
    await render(<CopyField secret value="example-key-nordlund-7f3a91c4" aria-label="Key" />);
    const input = page.getByRole('textbox', { name: 'Key' });
    await expect.element(input).toHaveValue('••••••••••••91c4');
    await page.getByRole('button', { name: 'Copy' }).click();
    expect(write).toHaveBeenCalledWith('example-key-nordlund-7f3a91c4');
    await page.getByRole('button', { name: 'Show value' }).click();
    await expect.element(input).toHaveValue('example-key-nordlund-7f3a91c4');
    await expect.element(page.getByRole('button', { name: 'Show value' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('selects the real value when copying fails', async () => {
    refuse();
    await render(<CopyField secret value="example-key-nordlund-7f3a91c4" aria-label="Key" />);
    await page.getByRole('button', { name: 'Copy' }).click();
    const input = page.getByRole('textbox', { name: 'Key' });
    await expect.element(input).toHaveFocus();
    const element = input.element() as HTMLInputElement;
    expect(element.value.slice(element.selectionStart!, element.selectionEnd!)).toBe('example-key-nordlund-7f3a91c4');
    await expect.element(page.getByText(/copy it with your keyboard/).first()).toBeInTheDocument();
  });
});

describe('CopyField, review', () => {
  it('still selects the value when someone else holds a ref to the input', async () => {
    refuse();
    const ref = createRef<HTMLInputElement>();
    await render(<CopyField ref={ref} value="NL-1042" aria-label="Order" />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    await page.getByRole('button', { name: 'Copy' }).click();
    await expect.element(page.getByRole('textbox', { name: 'Order' })).toHaveFocus();
  });

  it('keeps a name when an icon button is handed an undefined one', async () => {
    await render(<CopyButton value="x" size="icon" aria-label={undefined} />);
    await expect.element(page.getByRole('button', { name: 'Copy' })).toBeInTheDocument();
  });
});

it('starts the change of words from where the letters are', async () => {
  refuse();
  await render(<CopyButton value="x">Copy order number</CopyButton>);
  const first = () => document.querySelector('[data-letter]:not([data-ghost])')!.getBoundingClientRect().left;
  const before = first();
  let start: number | undefined;
  // Stops every movement the moment the old letters are put back as copies.
  const watch = new MutationObserver(() => {
    if (start !== undefined || !document.querySelector('[data-letter][data-ghost]')) return;
    for (const animation of document.getAnimations()) {
      animation.pause();
      animation.currentTime = 0;
    }
    start = first();
  });
  watch.observe(document.body, { subtree: true, childList: true });
  await page.getByRole('button').click();
  await expect.poll(() => start).toBeDefined();
  watch.disconnect();
  expect(Math.abs(start! - before)).toBeLessThan(2);
});
