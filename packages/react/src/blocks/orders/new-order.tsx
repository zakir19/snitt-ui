'use client';

import { Button } from '@snitt-ui/react/button';
import { DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@snitt-ui/react/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { NumberField } from '@snitt-ui/react/number-field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';
import { products } from './data.ts';

export interface Draft {
  customer: string;
  email: string;
  product: string;
  quantity: number;
}

/** An order taken over the phone or in the shop. */
export function NewOrder({ onCreate }: { onCreate: (draft: Draft) => void }) {
  return (
    <Form
      className="flex min-h-0 flex-1 flex-col"
      onFormSubmit={(values) =>
        onCreate({
          customer: String(values.customer).trim(),
          email: String(values.email),
          product: String(values.product),
          quantity: Number(values.quantity) || 1,
        })
      }
    >
      <DialogHeader>
        <DialogTitle>New order</DialogTitle>
        <DialogDescription>We send the customer a payment link. You pack it once it is paid.</DialogDescription>
      </DialogHeader>
      <DialogBody>
        <FieldGroup>
          <Field name="customer">
            <FieldLabel>Customer</FieldLabel>
            <Input required autoComplete="off" />
            <FieldError match="valueMissing">Write the customer’s name.</FieldError>
          </Field>
          <Field name="email">
            <FieldLabel>Email</FieldLabel>
            <Input type="email" required autoComplete="off" />
            <FieldError match="valueMissing">Write where to send the payment link.</FieldError>
            <FieldError match="typeMismatch">Add the part after @, for example post.example.</FieldError>
          </Field>
          <Field name="product">
            <FieldLabel nativeLabel={false}>Product</FieldLabel>
            <Select items={products} required>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Pick a product" />
              </SelectTrigger>
              <SelectContent>
                {products.map((product) => (
                  <SelectItem key={product.value} value={product.value}>
                    {product.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError match="valueMissing">Pick what they are buying.</FieldError>
          </Field>
          <Field name="quantity">
            <FieldLabel>Quantity</FieldLabel>
            <NumberField defaultValue={1} min={1} max={20} />
          </Field>
        </FieldGroup>
      </DialogBody>
      <DialogFooter>
        <DialogClose render={<Button variant="secondary">Cancel</Button>} />
        <FormSubmit>Create order</FormSubmit>
      </DialogFooter>
    </Form>
  );
}
