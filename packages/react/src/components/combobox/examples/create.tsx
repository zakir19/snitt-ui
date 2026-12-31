'use client';

import { PlusIcon } from 'lucide-react';
import { useState } from 'react';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@snitt-ui/react/combobox';
import { Field, FieldLabel } from '@snitt-ui/react/field';

interface Category {
  value: string;
  label: string;
  isNew?: boolean;
}

export default function ComboboxCreate() {
  const [categories, setCategories] = useState<Category[]>([
    { value: 'jackets', label: 'Jackets' },
    { value: 'boots', label: 'Boots' },
    { value: 'wool', label: 'Wool' },
  ]);
  const [value, setValue] = useState<Category | null>(null);
  const [text, setText] = useState('');

  const typed = text.trim();
  const exists = categories.some((category) => category.label.toLowerCase() === typed.toLowerCase());
  const items = typed && !exists ? [...categories, { value: typed, label: typed, isNew: true }] : categories;

  return (
    <Field className="max-w-xs">
      <FieldLabel>Category</FieldLabel>
      <Combobox
        items={items}
        // Enter takes the first row, so a new entry needs no arrow key.
        autoHighlight
        value={value}
        inputValue={text}
        onInputValueChange={setText}
        filter={(category: Category, query: string) =>
          category.isNew || category.label.toLowerCase().includes(query.trim().toLowerCase())
        }
        onValueChange={(next: Category | null) => {
          if (next?.isNew) {
            const created = { value: next.value, label: next.label };
            setCategories((all) => [...all, created]);
            setValue(created);
          } else {
            setValue(next);
          }
        }}
      >
        <ComboboxInput placeholder="Search or add" />
        <ComboboxContent>
          <ComboboxList>
            {(category: Category) => (
              <ComboboxItem key={category.isNew ? 'new' : category.value} value={category}>
                {category.isNew ? (
                  <>
                    <PlusIcon aria-hidden="true" />
                    Add “{category.label}”
                  </>
                ) : (
                  category.label
                )}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
