'use client';

import { useState } from 'react';
import { Listbox, ListboxItem } from '@snitt-ui/react/listbox';

const columns = ['Order', 'Customer', 'Date', 'Status', 'Carrier', 'Total', 'Note'];

export default function ListboxMultiple() {
  const [shown, setShown] = useState(['Order', 'Customer', 'Status']);
  return (
    <div className="grid max-w-xs gap-1.5">
      <p id="columns-title" className="text-sm font-medium">
        Columns in the order list
      </p>
      <Listbox multiple value={shown} onValueChange={setShown} aria-labelledby="columns-title" aria-describedby="columns-count">
        {columns.map((column) => (
          <ListboxItem key={column} value={column}>
            {column}
          </ListboxItem>
        ))}
      </Listbox>
      <p id="columns-count" className="text-sm text-muted-foreground">
        {shown.length} of {columns.length} shown
      </p>
    </div>
  );
}
