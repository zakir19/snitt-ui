import { useEffect, useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Markdown } from '@snitt-ui/react/markdown';

const reply = `The **three late orders** wait for the same jacket. See the [delivery note](https://supplier.example/note/88).

| Order | Customer |
| --- | --- |
| 4798 | Aksel Berg |
| 4802 | Maja Lindqvist |

Send this to each of them:

\`\`\`text
Your jacket leaves us on *Friday*.
\`\`\``;

export default function MarkdownStreaming() {
  const [length, setLength] = useState(reply.length);
  const writing = length < reply.length;

  useEffect(() => {
    if (!writing) return;
    const timer = setTimeout(() => setLength((current) => current + 6), 60);
    return () => clearTimeout(timer);
  }, [writing, length]);

  return (
    <div className="mx-auto grid w-full max-w-xl gap-3 text-sm">
      <Button variant="secondary" size="sm" className="justify-self-start" disabled={writing} focusableWhenDisabled onClick={() => setLength(0)}>
        Write it again
      </Button>
      <Markdown streaming={writing}>{reply.slice(0, length)}</Markdown>
    </div>
  );
}
