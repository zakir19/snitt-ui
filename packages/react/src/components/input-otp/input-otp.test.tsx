import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { settled } from '../../../test/a11y.ts';
import { Field, FieldLabel } from '../field/field.tsx';
import { InputOTP } from './input-otp.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const cells = () => [...document.querySelectorAll<HTMLInputElement>('[data-slot="input-otp-input"]')];
const code = () => cells().map((cell) => cell.value).join('');
const boxes = () => [...document.querySelectorAll<HTMLElement>('[data-slot="input-otp-slot"]')];

const view = (props: Partial<Parameters<typeof InputOTP>[0]> = {}) => (
  <Field>
    <FieldLabel>Code</FieldLabel>
    <InputOTP length={4} {...props} />
  </Field>
);

describe('InputOTP', () => {
  it('moves on as you type and reports the complete code once', async () => {
    const onComplete = vi.fn();
    await render(view({ onComplete }));
    await page.getByRole('textbox', { name: 'Code', exact: true }).click();
    await userEvent.keyboard('4829');
    expect(code()).toBe('4829');
    expect(onComplete.mock.calls).toEqual([['4829']]);
  });

  it('takes a pasted code, and drops what is not a digit', async () => {
    await render(view());
    const first = cells()[0]!;
    first.focus();
    const data = new DataTransfer();
    data.setData('text/plain', '48 29');
    first.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }));
    await expect.poll(code).toBe('4829');
  });

  it('asks for the code from a message, and names every cell', async () => {
    await render(view());
    expect(cells()[0]).toHaveProperty('autocomplete', 'one-time-code');
    expect(cells()[0]).toHaveProperty('inputMode', 'numeric');
    await expect.element(page.getByRole('textbox', { name: 'Character 3 of 4' })).toBeInTheDocument();
  });

  it('removes with Backspace and moves with arrows', async () => {
    await render(view({ defaultValue: '12' }));
    await userEvent.tab();
    await userEvent.keyboard('{End}');
    await userEvent.keyboard('{Backspace}');
    await expect.poll(code).toBe('1');
    await userEvent.keyboard('{Home}');
    expect(document.activeElement).toBe(cells()[0]);
  });

  it('closes the cuts when the code is complete', async () => {
    await render(view());
    await userEvent.tab();
    await userEvent.keyboard('123');
    await settled();
    const gap = () => boxes()[1]!.getBoundingClientRect().left - boxes()[0]!.getBoundingClientRect().right;
    await expect.poll(() => Math.round(gap())).toBe(2);
    await userEvent.keyboard('4');
    await expect.poll(() => Math.round(gap())).toBe(0);
  });

  it('keeps the ring on the cell you are in', async () => {
    await render(view());
    await userEvent.tab();
    await userEvent.keyboard('1');
    await settled();
    const ring = document.querySelector<HTMLElement>('[data-slot="glider"]')!;
    await expect.poll(() => Math.round(ring.getBoundingClientRect().left - boxes()[1]!.getBoundingClientRect().left)).toBe(0);
  });

  it('hides a masked code', async () => {
    await render(view({ mask: true, defaultValue: '1234' }));
    expect(cells().every((cell) => cell.type === 'password')).toBe(true);
    expect(boxes()[0]!.textContent).toBe('•');
  });

  it('marks a wrong code on every cell', async () => {
    await render(<InputOTP aria-label="Code" length={4} invalid defaultValue="0000" />);
    expect(cells().every((cell) => cell.getAttribute('aria-invalid') === 'true')).toBe(true);
  });
});

describe('InputOTP, review', () => {
  const ring = () => document.querySelector<HTMLElement>('[data-slot="glider"]')!;

  it('shows which cell you are on when you go back into a complete code', async () => {
    await render(view());
    await userEvent.tab();
    await userEvent.keyboard('1234');
    await expect.poll(() => getComputedStyle(ring()).opacity).toBe('0');
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => getComputedStyle(ring()).opacity).toBe('1');
    await settled();
    await expect.poll(() => Math.round(ring().getBoundingClientRect().left - boxes()[2]!.getBoundingClientRect().left)).toBe(0);
    await userEvent.keyboard('{ArrowRight}');
    await expect.poll(() => getComputedStyle(ring()).opacity).toBe('0');
  });

  it('goes back to its starting code when the form is reset', async () => {
    await render(
      <form>
        <InputOTP aria-label="Code" length={4} defaultValue="1" name="code" />
        <button type="reset">Reset</button>
      </form>,
    );
    cells()[0]!.focus();
    await userEvent.keyboard('4829');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(code).toBe('1');
  });

  it('tells every cell that its Field is invalid', async () => {
    await render(
      <Field invalid>
        <FieldLabel>Code</FieldLabel>
        <InputOTP length={4} />
      </Field>,
    );
    await expect.poll(() => cells().map((cell) => cell.getAttribute('aria-invalid')).join()).toBe('true,true,true,true');
  });
});
