'use client';

import { CopyButton } from '@snitt-ui/react/copy-button';
import { Splice, spliceText } from '@snitt-ui/react/splice';
import { useState } from 'react';

const answers = [
  {
    id: 'a',
    name: 'Draft A',
    pieces: [
      { id: 'a1', part: 'greeting', text: 'Dear Ms Haddad,' },
      { id: 'a2', part: 'problem', text: 'Your boots were sent to our shop in Malmö by mistake. That was our error.' },
      { id: 'a3', part: 'offer', text: 'We can send a new pair today, or pay you back.' },
    ],
  },
  {
    id: 'b',
    name: 'Draft B',
    pieces: [
      { id: 'b1', part: 'greeting', text: 'Hi Noor,' },
      { id: 'b2', part: 'problem', text: 'There seems to have been an issue with your delivery.' },
      { id: 'b3', part: 'offer', text: 'A new pair leaves today and is with you on Thursday. The delivery is on us.' },
    ],
  },
];

export default function SpliceParts() {
  const [value, setValue] = useState<readonly string[]>(['b1', 'a2']);
  return (
    <Splice answers={answers} value={value} onValueChange={setValue}>
      <CopyButton variant="outline" size="sm" value={spliceText(answers, value)}>
        Copy the answer
      </CopyButton>
    </Splice>
  );
}
