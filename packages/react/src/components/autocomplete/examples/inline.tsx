'use client';

import { useState } from 'react';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@snitt-ui/react/autocomplete';
import { Field, FieldLabel } from '@snitt-ui/react/field';

const domains = ['nordlund.example', 'fjallsport.example', 'vildmarken.example'];

export default function AutocompleteInline() {
  const [address, setAddress] = useState('');
  const name = address.split('@')[0];
  const suggestions = name ? domains.map((domain) => `${name}@${domain}`) : [];
  return (
    <Field className="max-w-xs">
      <FieldLabel>Customer email</FieldLabel>
      <Autocomplete items={suggestions} value={address} onValueChange={setAddress} mode="both">
        <AutocompleteInput type="email" autoComplete="off" placeholder="name@company.example" />
        {suggestions.length ? (
          <AutocompleteContent>
            <AutocompleteList>
              {(suggestion: string) => (
                <AutocompleteItem key={suggestion} value={suggestion}>
                  {suggestion}
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        ) : null}
      </Autocomplete>
    </Field>
  );
}
