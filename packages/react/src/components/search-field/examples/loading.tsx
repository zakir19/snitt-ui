import { SearchField } from '@snitt-ui/react/search-field';
import { useEffect, useState } from 'react';

export default function SearchFieldLoading() {
  const [query, setQuery] = useState('');
  const [done, setDone] = useState('');

  // Stands in for a request to your server.
  useEffect(() => {
    const timer = setTimeout(() => setDone(() => query), 900);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <SearchField
      className="max-w-xs"
      aria-label="Search products"
      placeholder="Search products"
      value={query}
      onValueChange={setQuery}
      loading={query !== done}
    />
  );
}
