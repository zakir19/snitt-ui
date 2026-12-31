import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from '@snitt-ui/react/prompt-input';

export default function PromptInputQueue() {
  const [running, setRunning] = useState(true);
  const [queue, setQueue] = useState<string[]>([]);

  return (
    <div className="mx-auto grid w-full max-w-lg gap-2">
      <ul aria-label="Waiting to be sent" className="grid gap-1 text-sm text-muted-foreground">
        {queue.map((text, index) => (
          <li key={index} className="truncate">
            {index + 1}. {text}
          </li>
        ))}
      </ul>
      <PromptInput
        status={running ? 'streaming' : 'ready'}
        onStop={() => setRunning(false)}
        onQueue={({ text }) => setQueue((all) => [...all, text])}
        onSubmit={() => Promise.reject(new Error('offline'))}
      >
        <PromptInputTextarea placeholder="Write the next question" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <Button variant="ghost" size="sm" className="justify-self-start" disabled={running} focusableWhenDisabled onClick={() => setRunning(true)}>
        Start a reply
      </Button>
    </div>
  );
}
