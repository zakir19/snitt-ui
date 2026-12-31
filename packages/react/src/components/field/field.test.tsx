import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-react';
import { describeExamples } from '../../../test/examples.tsx';
import { Input } from '../input/input.tsx';
import { LocaleProvider } from '../locale-provider/locale-provider.tsx';
import Validation from './examples/validation.tsx';
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from './field.tsx';

describeExamples(import.meta.glob('./examples/*.tsx', { eager: true }));

describe('Field', () => {
  it('connects label, hint and error to the control', async () => {
    await render(
      <Field invalid>
        <FieldLabel>Email</FieldLabel>
        <Input />
        <FieldDescription>For receipts.</FieldDescription>
        <FieldError match>Add an @.</FieldError>
      </Field>,
    );
    const input = page.getByRole('textbox', { name: 'Email' });
    await expect.element(input).toHaveAccessibleDescription('For receipts. Add an @.');
    await expect.element(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('waits for submit, then checks on every change', async () => {
    await render(
      <form onSubmit={(event) => event.preventDefault()}>
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <Input required />
          <FieldError match="valueMissing">Write your email.</FieldError>
        </Field>
        <button type="submit">Send</button>
      </form>,
    );
    const input = page.getByRole('textbox', { name: 'Email' });
    await input.click();
    await userEvent.tab();
    expect(page.getByText('Write your email.').query()).toBeNull();
  });

  it('says optional in the provider’s language', async () => {
    await render(
      <LocaleProvider locale="sv-SE" labels={{ field: { optional: 'Valfritt' } }}>
        <Field>
          <FieldLabel optional>Telefon</FieldLabel>
          <Input />
        </Field>
      </LocaleProvider>,
    );
    await expect.element(page.getByRole('textbox')).toHaveAccessibleName('Telefon Valfritt');
  });

  it('names a group of controls after its legend', async () => {
    await render(
      <FieldSet>
        <FieldLegend>Delivery</FieldLegend>
        <Input aria-label="Street" />
      </FieldSet>,
    );
    await expect.element(page.getByRole('group', { name: 'Delivery' })).toBeInTheDocument();
  });

  it('shows its own message when the validation example is sent empty, then follows the typing', async () => {
    await render(<Validation />);
    await page.getByRole('button', { name: 'Send invite' }).click();
    await expect.element(page.getByText('Write the address you sign in with.')).toBeVisible();
    await expect.element(page.getByRole('textbox')).toHaveFocus();
    await userEvent.keyboard('maja');
    await expect.element(page.getByText(/Add the part after @/)).toBeVisible();
    await userEvent.keyboard('@nordlund.example');
    await expect.element(page.getByRole('textbox')).not.toHaveAttribute('aria-invalid', 'true');
  });
});
