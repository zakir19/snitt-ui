import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useRef, useState } from 'react';

export default function EmptyNoResults() {
  const [query, setQuery] = useState('Jonsson');
  const search = useRef<HTMLInputElement>(null);
  return (
    <div className="grid w-full max-w-md gap-3">
      <label className="grid gap-1.5 text-sm font-medium">
        Search orders
        <input ref={search} className="sn-well h-9 px-3 font-normal" value={query} onChange={(event) => setQuery(event.target.value)} />
      </label>
      <p role="status" className="sr-only">
        {query ? 'No orders found' : ''}
      </p>
      {query ? (
        <Empty>
          <EmptyMedia>
            <EmptyArt name="search" />
          </EmptyMedia>
          <EmptyTitle>No orders found</EmptyTitle>
          <EmptyDescription>Nothing matches “{query}”. Check the spelling or search by order number.</EmptyDescription>
          <EmptyActions>
            <Button
              variant="outline"
              onClick={() => {
                setQuery('');
                // The button leaves with the message, so focus goes back to the search.
                search.current?.focus();
              }}
            >
              Clear search
            </Button>
          </EmptyActions>
        </Empty>
      ) : (
        <ul className="grid gap-1 rounded-xl bg-card p-4 text-sm text-card-foreground">
          <li>Order 1042, Maja Lindqvist</li>
          <li>Order 1041, Aksel Berg</li>
        </ul>
      )}
    </div>
  );
}
