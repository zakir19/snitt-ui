import { useEffect, useState } from 'react';
import type { ChatStatus } from '@snitt-ui/react/message';
import { PromptInput, PromptInputSubmit, PromptInputTextarea, PromptInputToolbar } from '@snitt-ui/react/prompt-input';

export default function PromptInputBasic() {
  const [status, setStatus] = useState<ChatStatus>('ready');
  const [sent, setSent] = useState('');

  useEffect(() => {
    if (status !== 'streaming') return;
    const timer = setTimeout(() => setStatus('ready'), 3000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <div className="mx-auto grid w-full max-w-lg gap-2">
      <p role="status" className="min-h-5 truncate text-sm text-muted-foreground">
        {sent ? `Sent: ${sent}` : ''}
      </p>
      <PromptInput
        status={status}
        onStop={() => setStatus('ready')}
        onSubmit={({ text }) => {
          setSent(text);
          setStatus('streaming');
        }}
      >
        <PromptInputTextarea placeholder="Ask about orders, stock or invoices" />
        <PromptInputToolbar>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
    </div>
  );
}
