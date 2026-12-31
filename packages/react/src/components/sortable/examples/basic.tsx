import { useState } from 'react';
import { Sortable, SortableHandle, SortableItem, SortableMenu } from '@snitt-ui/react/sortable';

const products: Record<string, string> = {
  shell: 'Shell jacket',
  fleece: 'Fleece pullover',
  boots: 'Trail boots',
  socks: 'Wool socks',
  pack: 'Day pack, 22 litres',
};

export default function SortableBasic() {
  const [order, setOrder] = useState(Object.keys(products));
  return (
    <Sortable aria-label="Featured products" onReorder={setOrder} className="w-full max-w-sm">
      {order.map((id) => (
        <SortableItem key={id} value={id} label={products[id] ?? id}>
          <SortableHandle />
          <span className="min-w-0 truncate">{products[id]}</span>
          <SortableMenu />
        </SortableItem>
      ))}
    </Sortable>
  );
}
