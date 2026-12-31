import { useState } from 'react';
import { confirm, ConfirmProvider } from '@snitt-ui/react/alert-dialog';
import { Button } from '@snitt-ui/react/button';

export default function AlertDialogConfirm() {
  const [status, setStatus] = useState('');

  async function archive() {
    const yes = await confirm({
      title: 'Archive the autumn collection?',
      description: 'Its 34 products disappear from the shop until you restore them.',
      action: 'Archive collection',
    });
    setStatus(yes ? 'Collection archived.' : 'Nothing changed.');
  }

  return (
    <ConfirmProvider>
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="secondary" onClick={archive}>
          Archive collection
        </Button>
        <p role="status" className="text-sm text-muted-foreground">
          {status}
        </p>
      </div>
    </ConfirmProvider>
  );
}
