import { SearchField } from '@snitt-ui/react/search-field';
import { useState } from 'react';

const orders = ['1041 Maja Lindqvist', '1042 Aksel Berg', '1043 Noor Haddad', '1044 Jonas Ek'];

export default function SearchFieldBasic() {
  const [query, setQuery] = useState('');
  const found = orders.filter((order) => order.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className="grid max-w-xs gap-2">
      <SearchField aria-label="Search orders" placeholder="Search orders" value={query} onValueChange={setQuery} />
      <ul className="grid gap-1 text-sm">
        {found.map((order) => (
          <li key={order}>{order}</li>
        ))}
      </ul>
      {found.length ? null : <p className="text-sm text-muted-foreground">No orders match. Try a name or a number.</p>}
    </div>
  );
}
