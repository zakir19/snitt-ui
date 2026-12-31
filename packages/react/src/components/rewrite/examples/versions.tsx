'use client';

import { Button } from '@snitt-ui/react/button';
import { Rewrite, RewriteCompare, RewriteText, RewriteVersions } from '@snitt-ui/react/rewrite';
import { useState } from 'react';

const written = [
  'Your order 10482 has been delayed. The warehouse is out of the Tarn jacket in size M. We expect more on Thursday. We are sorry about this.',
  'We are sorry: your order 10482 is late. The Tarn jacket in size M sold out, and more arrive on Thursday. You do not have to do anything.',
  'Your Tarn jacket in size M ships on Thursday. We are sorry that order 10482 is late: the size sold out. You do not have to do anything, or you can choose another colour today.',
];

export default function RewriteVersionsExample() {
  const [count, setCount] = useState(2);
  return (
    <Rewrite versions={written.slice(0, count)} className="w-full max-w-lg rounded-xl bg-card p-4">
      <RewriteText marks />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <RewriteVersions />
        <RewriteCompare className="ms-auto" />
        <Button size="sm" disabled={count === written.length} onClick={() => setCount(count + 1)}>
          Write it again
        </Button>
      </div>
    </Rewrite>
  );
}
