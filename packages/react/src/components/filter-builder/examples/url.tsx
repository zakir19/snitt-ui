'use client';

import { filterFromParam, filterToParam, FilterBuilder, type FilterField } from '@snitt-ui/react/filter-builder';
import { useState } from 'react';

const fields: FilterField[] = [
  { id: 'name', label: 'Name', type: 'text' },
  { id: 'orders', label: 'Orders', type: 'number' },
];

// What the address would hold. In an app, read it from your router.
const fromAddress = '["and",[["name","contains","Berg"]]]';

export default function FilterBuilderUrl() {
  // Read the address once, then keep the filter in state and write it back.
  const [filter, setFilter] = useState(() => filterFromParam(fromAddress, fields));
  const param = filterToParam(filter);
  return (
    <div className="flex w-full max-w-2xl flex-col gap-3">
      <FilterBuilder fields={fields} value={filter} onValueChange={setFilter} />
      <code className="rounded-lg bg-block p-3 text-xs wrap-anywhere text-muted-foreground">
        {param ? `?${new URLSearchParams({ filter: param })}` : 'No parameter'}
      </code>
    </div>
  );
}
