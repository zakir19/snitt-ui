'use client';

import { Artifact, ArtifactLayout } from '@snitt-ui/react/artifact';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const versions = [
  {
    id: 'v1',
    content: `export const winterSale = {
  discount: 20,
  starts: '2027-01-04',
};`,
  },
  {
    id: 'v2',
    content: `export const winterSale = {
  discount: 30,
  starts: '2027-01-04',
  ends: '2027-01-17',
};`,
  },
];

export default function ArtifactChat() {
  const [open, setOpen] = useState(false);
  return (
    <ArtifactLayout
      className="h-96"
      open={open}
      onOpenChange={setOpen}
      panel={<Artifact title="Winter sale settings" language="tsx" filename="winter-sale.ts" versions={versions} />}
    >
      <div className="mx-auto grid max-w-sm justify-items-start gap-3 p-2 text-sm">
        <p className="m-0 ms-auto rounded-xl bg-block px-3 py-2 text-secondary-foreground">
          Make the winter sale 30 % and end it after two weeks.
        </p>
        <p className="m-0">Done. The sale now runs from 4 to 17 January at 30 %.</p>
        <Button variant="outline" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? 'Hide the settings' : 'Open the settings'}
        </Button>
      </div>
    </ArtifactLayout>
  );
}
