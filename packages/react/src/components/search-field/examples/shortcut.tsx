import { SearchField } from '@snitt-ui/react/search-field';
import { useState } from 'react';

export default function SearchFieldShortcut() {
  const [last, setLast] = useState('');
  return (
    <search className="grid max-w-xs gap-2">
      <SearchField aria-label="Search customers" placeholder="Search customers" shortcut="mod+k" onSearch={setLast} />
      <p role="status" className="text-sm text-muted-foreground">
        {last ? `Searched for ${last}` : 'Press Enter to search.'}
      </p>
    </search>
  );
}
