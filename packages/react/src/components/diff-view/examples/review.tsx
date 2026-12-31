'use client';

import { applyDecisions, DiffView, type DiffDecision } from '@snitt-ui/react/diff-view';
import { useState } from 'react';

const before = `Hi Aksel,

Your order 1048 has shipped. It should reach you within five working days.

The jacket and the two pairs of socks are in one parcel.
The wool hat was out of stock, so we will send it later.
You will not pay extra for the second parcel.

You can return anything within 14 days.

Kind regards,
Maja at Nordlund & Co
`;

const after = `Hi Aksel,

Your order 1048 is on its way. It should reach you within three working days.

The jacket and the two pairs of socks are in one parcel.
The wool hat was out of stock, so we will send it later.
You will not pay extra for the second parcel.

You can return anything within 30 days, and returns are free.

Kind regards,
Maja at Nordlund & Co
`;

export default function DiffViewReview() {
  const [decisions, setDecisions] = useState<Readonly<Record<string, DiffDecision>>>({});
  const result = applyDecisions(before, after, decisions);
  return (
    <div className="grid w-full max-w-2xl gap-3">
      <DiffView
        reviewable
        filename="order-shipped.txt"
        original={before}
        modified={after}
        context={1}
        decisions={decisions}
        onDecisionsChange={setDecisions}
      />
      <p className="m-0 text-sm text-muted-foreground">
        The email would now be {result.length} characters long.
      </p>
    </div>
  );
}
