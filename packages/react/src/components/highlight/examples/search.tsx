import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Highlight } from '@snitt-ui/react/highlight';
import { Input } from '@snitt-ui/react/input';
import { useState } from 'react';

const customers = ['Maja Lindqvist, Malmö', 'Aksel Berg, Tromsø', 'Noor Haddad, Göteborg', 'Jonas Ek, Malmö'];

export default function HighlightSearch() {
  const [query, setQuery] = useState('malmo');
  const found = customers.filter((customer) =>
    customer.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="grid w-full max-w-xs gap-3">
      <Field>
        <FieldLabel>Find a customer</FieldLabel>
        <Input type="search" value={query} onValueChange={setQuery} />
      </Field>
      <ul className="grid gap-1 text-sm">
        {found.map((customer) => (
          <li key={customer}>
            <Highlight query={query}>{customer}</Highlight>
          </li>
        ))}
      </ul>
      <p className="text-sm text-muted-foreground" role="status">
        {found.length} of {customers.length} customers
      </p>
    </div>
  );
}
