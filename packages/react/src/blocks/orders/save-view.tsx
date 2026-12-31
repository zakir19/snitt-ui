'use client';

import { BookmarkPlusIcon } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit, type FormErrors } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@snitt-ui/react/popover';

/** Keeps the search and filters on screen as a tab of their own. */
export function SaveView({ taken, onSave }: { taken: string[]; onSave: (name: string) => void }) {
  const [open, setOpen] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setErrors({});
      }}
    >
      <PopoverTrigger render={<Button variant="soft" size="sm" />}>
        <BookmarkPlusIcon aria-hidden="true" />
        Save view
      </PopoverTrigger>
      <PopoverContent align="end">
        <PopoverTitle>Save this view</PopoverTitle>
        <Form
          errors={errors}
          className="mt-3 grid gap-3"
          onFormSubmit={(values) => {
            const name = String(values.name).trim();
            if (taken.some((other) => other.toLocaleLowerCase() === name.toLocaleLowerCase())) {
              setErrors({ name: 'There is already a view with that name.' });
              return;
            }
            setOpen(false);
            onSave(name);
          }}
        >
          <Field name="name">
            <FieldLabel>Name</FieldLabel>
            <Input required autoComplete="off" />
            <FieldError match="valueMissing">Give the view a name.</FieldError>
            <FieldError />
          </Field>
          <FormSubmit size="sm">
            Save
          </FormSubmit>
        </Form>
      </PopoverContent>
    </Popover>
  );
}
