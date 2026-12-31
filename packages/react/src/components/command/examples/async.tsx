'use client';

import { useEffect, useState } from 'react';
import { Command, CommandEmpty, CommandInput, CommandList, type CommandEntry } from '@snitt-ui/react/command';

const customers: CommandEntry[] = [
  { value: 'elin', label: 'Elin Sjöberg', description: 'elin@fjallsport.example' },
  { value: 'omar', label: 'Omar Nyström', description: 'omar@vildmarken.example' },
  { value: 'tove', label: 'Tove Ahlgren', description: 'tove@kustliv.example' },
  { value: 'viktor', label: 'Viktor Dahl', description: 'viktor@skogsbutiken.example' },
];

/** Stands in for your search request. */
function search(query: string): Promise<CommandEntry[]> {
  const found = customers.filter((customer) => customer.label.toLowerCase().includes(query.toLowerCase()));
  return new Promise((resolve) => setTimeout(() => resolve(found), 400));
}

export default function CommandAsync() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState({ query: '', items: customers });

  useEffect(() => {
    let stale = false;
    void search(query).then((items) => {
      if (!stale) setResult({ query, items });
    });
    return () => {
      stale = true;
    };
  }, [query]);

  return (
    <Command
      items={result.items}
      filter={false}
      loading={result.query !== query}
      query={query}
      onQueryChange={setQuery}
      className="max-w-md rounded-2xl border border-transparent bg-popover shadow-lg [--command-height:15rem]"
    >
      <CommandInput placeholder="Find a customer…" />
      <CommandList />
      <CommandEmpty>No customer by that name.</CommandEmpty>
    </Command>
  );
}
