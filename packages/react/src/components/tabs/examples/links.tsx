import { Tabs, TabsList, TabsTrigger } from '@snitt-ui/react/tabs';
import { useState } from 'react';

const pages = [
  { id: 'orders', label: 'Orders' },
  { id: 'customers', label: 'Customers' },
  { id: 'invoices', label: 'Invoices' },
];

export default function TabsLinks() {
  // In an app this comes from the router.
  const [page, setPage] = useState('orders');
  return (
    <Tabs value={page} onValueChange={(next) => setPage(String(next))}>
      <TabsList variant="line" activateOnFocus={false} aria-label="Shop">
        {pages.map(({ id, label }) => (
          // The link gets its text from the trigger.
          <TabsTrigger key={id} value={id} nativeButton={false} render={<a href={`#${id}`} />}>
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}
