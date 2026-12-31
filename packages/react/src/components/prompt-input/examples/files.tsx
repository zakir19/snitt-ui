import { useState } from 'react';
import {
  PromptInput,
  PromptInputAttachButton,
  PromptInputAttachments,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptInputTools,
} from '@snitt-ui/react/prompt-input';

export default function PromptInputFiles() {
  const [sent, setSent] = useState('');

  return (
    <div className="mx-auto grid w-full max-w-lg gap-2">
      <PromptInput
        accept="image/*,.pdf,.csv"
        maxFiles={4}
        maxSize={10_000_000}
        onSubmit={({ text, files }) => setSent(`${text || 'No text'}, ${files.length} files`)}
      >
        <PromptInputAttachments />
        <PromptInputTextarea placeholder="Attach an invoice and ask about it" />
        <PromptInputToolbar>
          <PromptInputTools>
            <PromptInputAttachButton />
          </PromptInputTools>
          <PromptInputSubmit />
        </PromptInputToolbar>
      </PromptInput>
      <p role="status" className="min-h-5 truncate text-sm text-muted-foreground">
        {sent ? `Sent: ${sent}` : ''}
      </p>
    </div>
  );
}
