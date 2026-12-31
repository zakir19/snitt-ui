'use client';

import { SearchIcon } from 'lucide-react';
import { useState } from 'react';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@snitt-ui/react/autocomplete';

const searches = [
  'rain jacket',
  'rain cover for backpack',
  'rain trousers children',
  'wool socks',
  'wool base layer',
  'winter boots',
];

export default function AutocompleteSearch() {
  const [sent, setSent] = useState('');
  return (
    <form
      role="search"
      className="grid max-w-sm gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        setSent(String(new FormData(event.currentTarget).get('q')));
      }}
    >
      <Autocomplete items={searches} name="q" submitOnItemClick>
        <AutocompleteInput size="lg" aria-label="Search the shop" placeholder="Search the shop">
          <SearchIcon aria-hidden="true" />
        </AutocompleteInput>
        <AutocompleteContent>
          <AutocompleteList>
            {(search: string) => (
              <AutocompleteItem key={search} value={search}>
                {search}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <p role="status" className="text-sm text-muted-foreground">
        {sent ? `Searched for “${sent}”` : ''}
      </p>
    </form>
  );
}
