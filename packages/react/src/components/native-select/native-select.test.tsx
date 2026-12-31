import { Form } from '@base-ui/react/form';
import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Field, FieldError, FieldLabel } from '../field/field.tsx';
import { NativeSelect, NativeSelectOption } from './native-select.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

const select = page.getByRole('combobox', { name: 'Country' });

function Example({ disabled }: { disabled?: boolean }) {
  return (
    <Form>
      <Field name="country" disabled={disabled}>
        <FieldLabel>Country</FieldLabel>
        <NativeSelect required defaultValue="">
          <NativeSelectOption value="">Pick a country</NativeSelectOption>
          <NativeSelectOption value="SE">Sweden</NativeSelectOption>
          <NativeSelectOption value="NO">Norway</NativeSelectOption>
        </NativeSelect>
        <FieldError match="valueMissing">Pick a country.</FieldError>
      </Field>
      <button type="submit">Save</button>
    </Form>
  );
}

describe('NativeSelect', () => {
  it('is a real select, named by its label and sent with the form', async () => {
    await render(<Example />);
    await userEvent.selectOptions(select, 'NO');
    await expect.element(select).toHaveValue('NO');
    expect(new FormData(document.querySelector('form')!).get('country')).toBe('NO');
  });

  it('shows the error from the field on an empty submit', async () => {
    await render(<Example />);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Pick a country.')).toBeVisible();
    await expect.element(select).toHaveAttribute('aria-invalid', 'true');
  });

  it('keeps its label with an id of your own', async () => {
    await render(
      <Field>
        <FieldLabel>Country</FieldLabel>
        <NativeSelect id="country">
          <NativeSelectOption value="SE">Sweden</NativeSelectOption>
        </NativeSelect>
      </Field>,
    );
    expect(document.querySelector('label')?.htmlFor).toBe('country');
  });

  it('drops the error when the value is set from outside', async () => {
    const view = (value: string) => (
      <Form>
        <Field name="country">
          <FieldLabel>Country</FieldLabel>
          <NativeSelect required value={value} onChange={() => {}}>
            <NativeSelectOption value="">Pick a country</NativeSelectOption>
            <NativeSelectOption value="SE">Sweden</NativeSelectOption>
          </NativeSelect>
          <FieldError match="valueMissing">Pick a country.</FieldError>
        </Field>
        <button type="submit">Save</button>
      </Form>
    );
    const screen = await render(view(''));
    await page.getByRole('button', { name: 'Save' }).click();
    await expect.element(page.getByText('Pick a country.')).toBeVisible();
    await screen.rerender(view('SE'));
    await expect.element(select).not.toHaveAttribute('aria-invalid', 'true');
  });

  it('shows several rows with multiple', async () => {
    await render(
      <NativeSelect aria-label="Countries" multiple>
        <NativeSelectOption value="SE">Sweden</NativeSelectOption>
        <NativeSelectOption value="NO">Norway</NativeSelectOption>
        <NativeSelectOption value="DK">Denmark</NativeSelectOption>
      </NativeSelect>,
    );
    expect(page.getByRole('listbox').element().getBoundingClientRect().height).toBeGreaterThan(60);
  });

  it('is disabled with its field', async () => {
    await render(<Example disabled />);
    await expect.element(select).toBeDisabled();
  });
});

