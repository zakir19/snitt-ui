'use client';

import { Trash2Icon } from 'lucide-react';
import { useState } from 'react';
import { HoldButton } from '@snitt-ui/react/hold-button';

export default function HoldButtonBasic() {
  const [count, setCount] = useState(0);
  return (
    <div className="grid justify-items-start gap-2">
      <HoldButton doneLabel="Draft deleted" againLabel="Press again" onConfirm={() => setCount((value) => value + 1)}>
        <Trash2Icon aria-hidden="true" />
        Hold to delete draft
      </HoldButton>
      <p role="status" className="text-sm text-muted-foreground">
        {count ? `Deleted ${count === 1 ? 'one draft' : `${count} drafts`}.` : ''}
      </p>
    </div>
  );
}
