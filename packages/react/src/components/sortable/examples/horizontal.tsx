import { useState } from 'react';
import { Sortable, SortableItem } from '@snitt-ui/react/sortable';

export default function SortableHorizontal() {
  const [order, setOrder] = useState(['Order', 'Customer', 'Total', 'Status', 'Date']);
  return (
    <div className="grid w-full max-w-md min-w-0 gap-2">
      <p className="text-sm font-medium">Column order</p>
      <Sortable aria-label="Column order" orientation="horizontal" onReorder={setOrder}>
        {order.map((name) => (
          <SortableItem key={name} value={name} label={name} className="min-h-9 rounded-full">
            {name}
          </SortableItem>
        ))}
      </Sortable>
    </div>
  );
}
