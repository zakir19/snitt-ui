import { useState } from 'react';
import { Sortable, SortableItem } from '@snitt-ui/react/sortable';

const steps = [
  { id: 'pick', title: 'Pick the items', who: 'Aksel Berg' },
  { id: 'check', title: 'Check the zips and seams', who: 'Noor Haddad' },
  { id: 'pack', title: 'Pack and weigh', who: 'Jonas Ek' },
  { id: 'label', title: 'Print the shipping label', who: 'Jonas Ek', locked: true },
];

export default function SortableWholeItem() {
  const [order, setOrder] = useState(steps.map((step) => step.id));
  return (
    <Sortable aria-label="Packing steps" onReorder={setOrder} className="w-full max-w-sm">
      {order.map((id) => {
        const step = steps.find((entry) => entry.id === id) ?? steps[0]!;
        return (
          <SortableItem key={id} value={id} label={step.title} disabled={step.locked}>
            <span className="min-w-0 flex-1 truncate">{step.title}</span>
            <span className="shrink-0 text-xs text-muted-foreground">{step.locked ? 'Locked' : step.who}</span>
          </SortableItem>
        );
      })}
    </Sortable>
  );
}
