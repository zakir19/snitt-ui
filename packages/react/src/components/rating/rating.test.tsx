import { describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { findViolations } from '../../../test/a11y.ts';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldLabel } from '../field/field.tsx';
import { Rating } from './rating.tsx';
import { createRef } from 'react';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const radio = (name: string) => page.getByRole('radio', { name, exact: true });
const fills = () => [...document.querySelectorAll<HTMLElement>('[data-slot=rating-fill]')].map((node) => Number(node.dataset.fill));

describe('Rating', () => {
  it('chooses with a click and clears when the same star is chosen again', async () => {
    const onValueChange = vi.fn();
    await render(<Rating aria-label="Order" onValueChange={onValueChange} />);
    await radio('3 of 5 stars').click();
    await expect.element(radio('3 of 5 stars')).toBeChecked();
    expect(onValueChange).toHaveBeenLastCalledWith(3);
    expect(fills()).toEqual([1, 1, 1, 0, 0]);
    await radio('3 of 5 stars').click();
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await expect.element(radio('3 of 5 stars')).not.toBeChecked();
    expect(fills()).toEqual([0, 0, 0, 0, 0]);
  });

  it('cannot be cleared with clearable off', async () => {
    const onValueChange = vi.fn();
    await render(<Rating clearable={false} defaultValue={2} onValueChange={onValueChange} />);
    await radio('2 of 5 stars').click();
    await userEvent.keyboard('{Delete}');
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('works from the keyboard', async () => {
    const onValueChange = vi.fn();
    await render(<Rating aria-label="Order" defaultValue={2} onValueChange={onValueChange} />);
    await userEvent.tab();
    await expect.element(radio('2 of 5 stars')).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect.element(radio('3 of 5 stars')).toBeChecked();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.element(radio('2 of 5 stars')).toBeChecked();
    await userEvent.keyboard('5');
    await expect.element(radio('5 of 5 stars')).toHaveFocus();
    await expect.element(radio('5 of 5 stars')).toBeChecked();
    await userEvent.keyboard('{Backspace}');
    expect(onValueChange).toHaveBeenLastCalledWith(0);
    await userEvent.keyboard(' ');
    await expect.element(radio('5 of 5 stars')).toBeChecked();
    await userEvent.keyboard(' ');
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it('previews under the pointer without choosing', async () => {
    const onValueChange = vi.fn();
    await render(<Rating defaultValue={1} onValueChange={onValueChange} />);
    await radio('4 of 5 stars').hover();
    await expect.poll(fills).toEqual([1, 1, 1, 1, 0]);
    await userEvent.unhover(radio('4 of 5 stars'));
    await expect.poll(fills).toEqual([1, 0, 0, 0, 0]);
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it('offers halves with targets large enough', async () => {
    await render(<Rating aria-label="Jacket" allowHalf />);
    await radio('2.5 of 5 stars').click();
    await expect.element(radio('2.5 of 5 stars')).toBeChecked();
    expect(fills()).toEqual([1, 1, 0.5, 0, 0]);
    expect((await findViolations()).join('\n')).toBe('');
  });

  it('follows a controlled value', async () => {
    const screen = await render(<Rating value={2} />);
    await radio('4 of 5 stars').click();
    await expect.element(radio('2 of 5 stars')).toBeChecked();
    await screen.rerender(<Rating value={5} />);
    await expect.element(radio('5 of 5 stars')).toBeChecked();
  });

  it('is one named picture when read-only, with any fraction', async () => {
    await render(<Rating readOnly value={4.3} />);
    await expect.element(page.getByRole('img', { name: '4.3 of 5 stars' })).toBeInTheDocument();
    expect(page.getByRole('radio').query()).toBeNull();
    expect(fills()[4]).toBeCloseTo(0.3);
  });

  it('names a single star in the singular', async () => {
    await render(<Rating readOnly max={1} value={1} />);
    await expect.element(page.getByRole('img', { name: '1 of 1 star', exact: true })).toBeInTheDocument();
  });

  it('says when nothing is rated', async () => {
    await render(<Rating readOnly />);
    await expect.element(page.getByRole('img', { name: 'Not rated' })).toBeInTheDocument();
  });

  it('takes its name from a field, sends its value and resets', async () => {
    await render(
      <form aria-label="Review">
        <Field name="delivery">
          <FieldLabel nativeLabel={false}>Delivery</FieldLabel>
          <Rating />
        </Field>
        <button type="reset">Reset</button>
      </form>,
    );
    await expect.element(page.getByRole('radiogroup', { name: 'Delivery' })).toBeInTheDocument();
    const form = document.querySelector('form')!;
    await radio('4 of 5 stars').click();
    await expect.poll(() => new FormData(form).get('delivery')).toBe('4');
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(fills).toEqual([0, 0, 0, 0, 0]);
  });

  it('takes nothing when disabled', async () => {
    const onValueChange = vi.fn();
    await render(<Rating disabled defaultValue={2} onValueChange={onValueChange} />);
    await radio('4 of 5 stars').click({ force: true });
    expect(onValueChange).not.toHaveBeenCalled();
    expect(fills()).toEqual([1, 1, 0, 0, 0]);
  });
});

describe('Rating in an app', () => {
  it('keeps resetting and taking digits when it has a ref', async () => {
    const ref = createRef<HTMLDivElement>();
    await render(
      <form>
        <Rating aria-label="Order" ref={ref} />
        <button type="reset">Reset</button>
      </form>,
    );
    expect(ref.current?.dataset.slot).toBe('rating');
    await userEvent.tab();
    await userEvent.keyboard('4');
    await expect.element(radio('4 of 5 stars')).toHaveFocus();
    await page.getByRole('button', { name: 'Reset' }).click();
    await expect.poll(fills).toEqual([0, 0, 0, 0, 0]);
  });

  it('keeps the score in the name of a read-only rating that is given a name', async () => {
    await render(
      <>
        <span id="what">Packing</span>
        <Rating readOnly value={4} aria-label="Delivery" />
        <Rating readOnly value={3} aria-labelledby="what" />
      </>,
    );
    await expect.element(page.getByRole('img', { name: 'Delivery: 4 of 5 stars', exact: true })).toBeInTheDocument();
    await expect.element(page.getByRole('img', { name: 'Packing 3 of 5 stars', exact: true })).toBeInTheDocument();
  });

  it('turns the arrows around right to left', async () => {
    await render(
      <div dir="rtl">
      <LocaleProvider locale="ar">
        <Rating aria-label="Order" defaultValue={2} />
      </LocaleProvider>
      </div>,
    );
    await userEvent.tab();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(fills).toEqual([1, 1, 1, 0, 0]);
  });
});
