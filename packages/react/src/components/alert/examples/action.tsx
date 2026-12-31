import { Alert, AlertAction, AlertClose, AlertDescription, AlertTitle } from '@snitt-ui/react/alert';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

export default function AlertWithAction() {
  const [open, setOpen] = useState(true);
  const [reordered, setReordered] = useState(false);
  return (
    <div className="w-full max-w-md">
      <Alert tone="warning" open={open} onOpenChange={setOpen}>
        <AlertTitle>Stock is low</AlertTitle>
        <AlertDescription>
          {reordered ? 'Twenty more are on the way.' : 'Only 2 Fjäll jackets are left in size M.'}
        </AlertDescription>
        <AlertAction>
          <Button size="sm" variant="outline" disabled={reordered} focusableWhenDisabled onClick={() => setReordered(true)}>
            Order 20 more
          </Button>
        </AlertAction>
        <AlertClose />
      </Alert>
      <Button variant="ghost" size="sm" className="mt-3" onClick={() => setOpen(true)} disabled={open} focusableWhenDisabled>
        Show the alert again
      </Button>
    </div>
  );
}
