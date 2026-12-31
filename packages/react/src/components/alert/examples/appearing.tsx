import { Alert, AlertClose, AlertDescription, AlertTitle } from '@snitt-ui/react/alert';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

export default function AlertAppearing() {
  const [failed, setFailed] = useState(false);
  return (
    <div className="w-full max-w-md">
      <Alert tone="destructive" open={failed} onOpenChange={setFailed}>
        <AlertTitle>Order not saved</AlertTitle>
        <AlertDescription>Check your connection, then save it again.</AlertDescription>
        <AlertClose />
      </Alert>
      <Button variant="outline" className="mt-3" onClick={() => setFailed(true)}>
        Save order
      </Button>
    </div>
  );
}
