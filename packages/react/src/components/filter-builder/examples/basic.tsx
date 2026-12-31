'use client';

import { emptyFilter, FilterBuilder, matchesFilter, type FilterField, type FilterGroup } from '@snitt-ui/react/filter-builder';
import { useState } from 'react';

const fields: FilterField[] = [
  { id: 'customer', label: 'Customer', type: 'text' },
  { id: 'total', label: 'Total, kr', type: 'number' },
  { id: 'placed', label: 'Placed', type: 'date' },
  {
    id: 'status',
    label: 'Status',
    type: 'options',
    options: [
      { value: 'paid', label: 'Paid' },
      { value: 'packing', label: 'Packing' },
      { value: 'returned', label: 'Returned' },
    ],
  },
];

const orders = [
  { id: '1041', customer: 'Maja Lindqvist', total: 2480, placed: '2026-06-02', status: 'paid' },
  { id: '1042', customer: 'Aksel Berg', total: 640, placed: '2026-06-05', status: 'packing' },
  { id: '1043', customer: 'Noor Haddad', total: 1890, placed: '2026-06-08', status: 'paid' },
  { id: '1044', customer: 'Jonas Ek', total: 320, placed: '2026-06-09', status: 'returned' },
];

const start: FilterGroup = {
  ...emptyFilter(),
  rules: [
    { id: 'a', field: 'status', operator: 'anyOf', value: ['paid'] },
    { id: 'b', field: 'total', operator: 'gt', value: 1000 },
  ],
};

export default function FilterBuilderBasic() {
  const [filter, setFilter] = useState(start);
  const shown = orders.filter((order) => matchesFilter(order, filter, fields));
  return (
    <div className="flex w-full max-w-2xl flex-col gap-4">
      <FilterBuilder fields={fields} value={filter} onValueChange={setFilter} />
      <div className="rounded-xl bg-card p-3 text-sm text-card-foreground">
        <p role="status" className="px-1 pb-1 font-medium">
          {shown.length} of {orders.length} orders
        </p>
        <ul>
          {shown.map((order) => (
            <li key={order.id} className="flex justify-between gap-3 px-1 py-1">
              <span className="truncate">
                #{order.id} {order.customer}
              </span>
              <span className="text-muted-foreground tabular-nums">{order.total} kr</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
