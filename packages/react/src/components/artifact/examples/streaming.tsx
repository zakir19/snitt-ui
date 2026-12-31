'use client';

import { Artifact } from '@snitt-ui/react/artifact';
import { Button } from '@snitt-ui/react/button';
import { useEffect, useState } from 'react';

const letter = `Dear Noor,

Thank you for eight good years at Nordlund & Co.
You opened the Östersund shop, trained most of us
and still answer the phone as if it were day one.

See you at dinner on Friday.

Maja`;

export default function ArtifactStreaming() {
  const [length, setLength] = useState(letter.length);
  const writing = length < letter.length;

  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => setLength((current) => current + 6), 60);
    return () => clearTimeout(timer);
  }, [writing, length]);

  return (
    <div className="grid w-full max-w-xl justify-items-start gap-3">
      <Button variant="outline" size="sm" onClick={() => setLength(0)} disabled={writing} focusableWhenDisabled>
        Write it again
      </Button>
      <div className="h-80 w-full">
        <Artifact
          title="A letter to Noor"
          language="markdown"
          content={letter.slice(0, length)}
          streaming={writing}
          preview={(text) => <div className="p-4 leading-6 whitespace-pre-wrap">{text}</div>}
        />
      </div>
    </div>
  );
}
