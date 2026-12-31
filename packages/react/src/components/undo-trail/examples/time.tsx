'use client';

import { Button } from '@snitt-ui/react/button';
import { UndoTrail, type UndoEntry } from '@snitt-ui/react/undo-trail';
import { useState } from 'react';

export default function UndoTrailTime() {
  const [sent, setSent] = useState<string>();
  const entries: UndoEntry[] = [
    ...(sent ? [{ id: 'email', title: 'Emailed 12 customers', detail: 'The Tarn jacket is back', until: sent, reason: 'It has been delivered' }] : []),
    { id: 'refund', title: 'Refunded 1 295 kr', until: false, reason: 'The money has left. Send Maja an invoice instead' },
    { id: 'note', title: 'Wrote a note on order 10482' },
  ];
  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <UndoTrail aria-label="What the agent did today" entries={entries} />
      <Button variant="outline" size="sm" onClick={() => setSent(new Date(Date.now() + 20_000).toISOString())}>
        Send the email
      </Button>
    </div>
  );
}
