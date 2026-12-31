'use client';

import { toneInstruction, TonePad, type ToneValue } from '@snitt-ui/react/tone-pad';
import { useState } from 'react';

const ends = { x: ['Plainer', 'More technical'], y: ['Shorter', 'Longer'] } as const;

export default function TonePadInstruction() {
  const [tone, setTone] = useState<ToneValue>({ x: 0.5, y: -1 });
  return (
    <div className="grid w-full max-w-xs gap-3">
      <TonePad aria-label="Tone of the product text" {...ends} value={tone} onValueChange={setTone} />
      <p className="text-center text-sm">{toneInstruction(tone, ends) || 'Nothing to change.'}</p>
    </div>
  );
}
