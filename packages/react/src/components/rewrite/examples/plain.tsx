'use client';

import { Button } from '@snitt-ui/react/button';
import { RewriteText } from '@snitt-ui/react/rewrite';
import { useState } from 'react';

const texts = [
  'The Tarn jacket keeps the rain out for a whole day. It weighs 340 grams and packs into its own pocket.',
  'It weighs 340 grams and packs into its own pocket. The Tarn jacket still keeps the rain out for a whole day.',
];

export default function RewritePlain() {
  const [at, setAt] = useState(0);
  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <RewriteText>{texts[at]}</RewriteText>
      <Button variant="outline" size="sm" onClick={() => setAt(1 - at)}>
        Start with the weight
      </Button>
    </div>
  );
}
