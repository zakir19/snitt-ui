import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormErrorSummary, FormSubmit, type StandardSchema } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { useState } from 'react';

interface Invoice {
  customer: string;
  amount: number;
  issued: string;
  due: string;
}

// Zod, Valibot and ArkType schemas already have this shape. Written by hand
// here so the example needs nothing installed.
const schema: StandardSchema<Invoice> = {
  '~standard': {
    version: 1,
    vendor: 'example',
    validate(value) {
      const { customer, amount, issued, due } = value as Record<string, string>;
      const number = Number(amount?.replace(',', '.'));
      const issues = [
        !customer && { path: ['customer'], message: 'Write who the invoice is for.' },
        !(number > 0) && { path: ['amount'], message: 'Write an amount above zero, such as 1250.' },
        due && issued && due < issued && { path: ['due'], message: 'Pick a day on or after the invoice date.' },
      ].filter((issue) => !!issue);
      return issues.length ? { issues } : { value: { customer: customer!, amount: number, issued: issued!, due: due! } };
    },
  },
};

export default function FormInvoice() {
  const [sent, setSent] = useState('');
  return (
    <Form
      className="w-full max-w-sm"
      schema={schema}
      onFormSubmit={(invoice) => setSent(`Invoice for ${invoice.customer} is ready to send.`)}
    >
      <FormErrorSummary />
      <FieldGroup>
        <Field name="customer">
          <FieldLabel>Customer</FieldLabel>
          <Input defaultValue="Aksel Berg" />
          <FieldError />
        </Field>
        <Field name="amount">
          <FieldLabel>Amount in SEK</FieldLabel>
          <Input inputMode="decimal" defaultValue="0" />
          <FieldError />
        </Field>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] items-start gap-3">
          <Field name="issued">
            <FieldLabel>Invoice date</FieldLabel>
            <Input type="date" defaultValue="2026-06-10" />
            <FieldError />
          </Field>
          <Field name="due">
            <FieldLabel>Due date</FieldLabel>
            <Input type="date" defaultValue="2026-06-01" />
            <FieldError />
          </Field>
        </div>
        <FormSubmit className="w-fit">Create invoice</FormSubmit>
      </FieldGroup>
      <p role="status" className="mt-3 text-sm text-success-ink empty:mt-0">
        {sent}
      </p>
    </Form>
  );
}
