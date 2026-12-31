'use client';

import { RewriteText } from '@snitt-ui/react/rewrite';
import { TonePad, type ToneValue } from '@snitt-ui/react/tone-pad';
import { useState } from 'react';

// Your model writes these. Here they are ready, so you can feel the pad.
const drafts = [
  [
    'Dear Aksel, invoice INV-2291 is due. Please pay by Friday.',
    'Hi Aksel, invoice INV-2291 is due. Could you pay it by Friday?',
    'Hi Aksel! INV-2291 is due. Can you sort it by Friday? Thanks!',
  ],
  [
    'Dear Aksel, invoice INV-2291 for 2 480 kr is now due. Please arrange the payment by Friday. Kind regards, Maja Lindqvist',
    'Hi Aksel, a reminder that invoice INV-2291 for 2 480 kr is due. Could you pay it by Friday? Thanks, Maja',
    'Hi Aksel! Just a nudge: invoice INV-2291 for 2 480 kr is due. Could you pay it by Friday? Thanks a lot, Maja',
  ],
  [
    'Dear Aksel, our records show that invoice INV-2291 for 2 480 kr is now due. Please arrange the payment by Friday, or let us know if anything about the order needs to be corrected first. Kind regards, Maja Lindqvist',
    'Hi Aksel, a reminder that invoice INV-2291 for 2 480 kr is due. Could you pay it by Friday? If something about the order is wrong, tell me and I will correct it first. Thanks, Maja',
    'Hi Aksel! I hope the jackets arrived in time for the season. Just a nudge: invoice INV-2291 for 2 480 kr is due. Could you pay it by Friday? If something about the order is wrong, tell me and I will fix it first. Thanks a lot, Maja',
  ],
];

export default function TonePadRewrite() {
  const [tone, setTone] = useState<ToneValue>({ x: 0, y: 0 });
  const draft = drafts[tone.y + 1]?.[tone.x + 1] ?? '';
  return (
    <div className="grid w-full max-w-2xl items-start gap-6 sm:grid-cols-[minmax(0,1fr)_15rem]">
      <RewriteText className="rounded-xl bg-card p-4 text-base sm:min-h-56">{draft}</RewriteText>
      <TonePad aria-label="Tone of the email" x={['More formal', 'Friendlier']} y={['Shorter', 'Longer']} steps={1} value={tone} onValueChange={setTone} />
    </div>
  );
}
