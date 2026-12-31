'use client';

import { ArchiveIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { ActionBar, ActionBarButton, ActionBarCount } from '@snitt-ui/react/action-bar';
import { Checkbox } from '@snitt-ui/react/checkbox';

const orders = [
  { id: 'NL-1042', customer: 'Maja Lindqvist' },
  { id: 'NL-1043', customer: 'Aksel Berg' },
  { id: 'NL-1044', customer: 'Noor Haddad' },
];

export default function ActionBarBasic() {
  const [selected, setSelected] = useState<string[]>([]);
  const [last, setLast] = useState('');
  const run = (what: string) => {
    setLast(`${what}: ${selected.join(', ')}.`);
    setSelected([]);
  };

  return (
    <div className="grid w-full max-w-md gap-3">
      <ul className="grid gap-0.5">
        {orders.map((order) => (
          <li key={order.id}>
            <label className="flex min-h-11 items-center gap-3 rounded-md bg-card px-3 text-sm text-card-foreground">
              <Checkbox
                checked={selected.includes(order.id)}
                onCheckedChange={(checked) =>
                  setSelected((current) => (checked ? [...current, order.id] : current.filter((id) => id !== order.id)))
                }
              />
              <span className="min-w-0 flex-1 truncate">{order.customer}</span>
              <span className="tabular-nums text-muted-foreground">{order.id}</span>
            </label>
          </li>
        ))}
      </ul>
      <ActionBar count={selected.length} onClear={() => setSelected([])}>
        <ActionBarCount />
        <ActionBarButton onClick={() => run('Archived')} aria-label="Archive">
          <ArchiveIcon aria-hidden="true" />
        </ActionBarButton>
        <ActionBarButton variant="destructive" onClick={() => run('Deleted')} aria-label="Delete">
          <Trash2Icon aria-hidden="true" />
        </ActionBarButton>
      </ActionBar>
      <p role="status" className="text-sm text-muted-foreground">
        {last}
      </p>
    </div>
  );
}
