'use client';

import { UndoTrail } from '@snitt-ui/react/undo-trail';
import { useState } from 'react';

const entries = [
  { id: 'publish', title: 'Published the page', detail: 'Rain jackets', needs: ['text', 'photos'] },
  { id: 'price', title: 'Lowered 3 prices', detail: 'Tarn, Fjell and Skog' },
  { id: 'photos', title: 'Added 6 photos', detail: 'Rain jackets', needs: ['page'] },
  { id: 'text', title: 'Wrote the text', detail: '140 words', needs: ['page'] },
  { id: 'page', title: 'Created a page', detail: 'Rain jackets' },
];

export default function UndoTrailBasic() {
  const [undone, setUndone] = useState<readonly string[]>([]);
  return <UndoTrail aria-label="What the agent did" className="max-w-md" entries={entries} undone={undone} onUndoneChange={setUndone} />;
}
