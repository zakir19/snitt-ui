'use client';

import { UndoTrail } from '@snitt-ui/react/undo-trail';
import { useRef } from 'react';

const entries = [
  { id: 'label', title: 'Printed a shipping label', detail: 'Order 10482' },
  { id: 'stock', title: 'Moved 4 jackets to Malmö', detail: 'From the warehouse in Umeå' },
];

export default function UndoTrailServer() {
  const tries = useRef(0);
  // Your own call. This one fails the first time, to show what happens.
  const undo = async (): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 900));
    tries.current += 1;
    if (tries.current === 1) throw new Error('No answer');
  };
  return <UndoTrail aria-label="What the stock agent did" className="max-w-md" entries={entries} onUndo={undo} onRedo={undo} />;
}
