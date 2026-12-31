'use client';

import { useEffect, useState } from 'react';
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  AutocompleteStatus,
} from '@snitt-ui/react/autocomplete';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Spinner } from '@snitt-ui/react/spinner';

const addresses = [
  'Storgatan 12, 411 24 Göteborg',
  'Storgatan 48, 903 26 Umeå',
  'Strandvägen 3, 185 31 Vaxholm',
  'Sjöviksvägen 9, 117 58 Stockholm',
  'Stationsvägen 1, 837 52 Åre',
];

// Stands in for a request to your server.
function search(query: string): Promise<string[]> {
  const needle = query.trim().toLowerCase();
  return new Promise((resolve) => {
    setTimeout(() => resolve(needle ? addresses.filter((address) => address.toLowerCase().includes(needle)) : []), 500);
  });
}

export default function AutocompleteAsync() {
  const [query, setQuery] = useState('');
  const [found, setFound] = useState<{ query: string; addresses: string[] }>({ query: '', addresses: [] });
  const loading = query !== found.query;
  const count = found.addresses.length;

  useEffect(() => {
    let current = true;
    void search(query).then((result) => {
      // A slow answer to old text is thrown away.
      if (current) setFound({ query, addresses: result });
    });
    return () => {
      current = false;
    };
  }, [query]);

  return (
    <Field className="max-w-sm">
      <FieldLabel>Delivery address</FieldLabel>
      <Autocomplete items={found.addresses} value={query} onValueChange={setQuery} filter={null}>
        <AutocompleteInput placeholder="Street and number" autoComplete="off" />
        {query ? (
          <AutocompleteContent>
            <AutocompleteStatus>
              {loading ? (
                <>
                  <Spinner label="" />
                  Looking up addresses
                </>
              ) : count === 0 ? (
                'No address found. You can still use what you typed.'
              ) : count === 1 ? (
                '1 address found'
              ) : (
                `${count} addresses found`
              )}
            </AutocompleteStatus>
            <AutocompleteList>
              {(address: string) => (
                <AutocompleteItem key={address} value={address}>
                  {address}
                </AutocompleteItem>
              )}
            </AutocompleteList>
          </AutocompleteContent>
        ) : null}
      </Autocomplete>
    </Field>
  );
}
