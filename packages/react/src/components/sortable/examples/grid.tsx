import { useState } from 'react';
import { Sortable, SortableItem, SortableMenu } from '@snitt-ui/react/sortable';

const categories = ['Jackets', 'Trousers', 'Boots', 'Base layers', 'Hats', 'Gloves', 'Packs', 'Tents'];

export default function SortableGrid() {
  const [order, setOrder] = useState(categories);
  return (
    <Sortable aria-label="Start page categories" orientation="grid" onReorder={setOrder} className="w-full max-w-xl">
      {order.map((name) => (
        <SortableItem key={name} value={name} label={name} className="h-24 items-end p-3 font-medium">
          <span className="min-w-0 truncate">{name}</span>
          <SortableMenu />
        </SortableItem>
      ))}
    </Sortable>
  );
}
