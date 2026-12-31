'use client';

import { Button } from '@snitt-ui/react/button';
import { Terminal } from '@snitt-ui/react/terminal';
import { useEffect, useState } from 'react';

const total = 60;
const lineFor = (index: number): string => `\u001b[2m${String(index + 1).padStart(2, '0')}\u001b[0m Sent invoice INV-${2200 + index}`;

export default function TerminalRunning() {
  const [count, setCount] = useState(14);
  const running = count < total;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setCount(count + 1), 250);
    return () => clearTimeout(timer);
  }, [count, running]);

  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <Terminal
        className="w-full"
        title="nordlund invoices send"
        running={running}
        exitCode={running ? undefined : 0}
        output={Array.from({ length: count }, (_, index) => lineFor(index)).join('\n')}
      />
      <Button variant="outline" size="sm" onClick={() => setCount(0)}>
        Run again
      </Button>
    </div>
  );
}
