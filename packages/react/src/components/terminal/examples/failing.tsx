'use client';

import { Button } from '@snitt-ui/react/button';
import { Terminal } from '@snitt-ui/react/terminal';
import { useEffect, useState } from 'react';

const steps = [
  'Reading stock from the warehouse',
  'Matching 212 products',
  '\u001b[31m✗\u001b[0m The warehouse did not answer. Try again in a minute.',
];

export default function TerminalFailing() {
  const [done, setDone] = useState(steps.length);
  const running = done < steps.length;

  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setDone(done + 1), 500);
    return () => clearTimeout(timer);
  }, [done, running]);

  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <Terminal
        className="w-full"
        title="nordlund stock sync --all-warehouses"
        running={running}
        exitCode={running ? undefined : 1}
        output={steps.slice(0, done).join('\n')}
      />
      <Button variant="outline" size="sm" disabled={running} focusableWhenDisabled onClick={() => setDone(1)}>
        Sync again
      </Button>
    </div>
  );
}
