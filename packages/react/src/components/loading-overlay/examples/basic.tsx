import { Button } from '@snitt-ui/react/button';
import { LoadingOverlay } from '@snitt-ui/react/loading-overlay';
import { useEffect, useState } from 'react';

const ORDERS = [
  ['1042', 'Maja Lindqvist', '1 290 kr'],
  ['1041', 'Aksel Berg', '640 kr'],
  ['1040', 'Noor Haddad', '2 150 kr'],
] as const;

export default function LoadingOverlayBasic() {
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 1800);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <LoadingOverlay loading={loading} label="Updating orders">
        <ul className="grid gap-2 rounded-xl bg-card p-4 text-sm text-card-foreground">
          {ORDERS.map(([id, name, total]) => (
            <li key={id} className="flex gap-3">
              <span className="text-muted-foreground tabular-nums">{id}</span>
              <span className="min-w-0 flex-1">{name}</span>
              <span className="tabular-nums">{total}</span>
            </li>
          ))}
        </ul>
      </LoadingOverlay>
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setLoading(true)}>
        Refresh orders
      </Button>
    </div>
  );
}
