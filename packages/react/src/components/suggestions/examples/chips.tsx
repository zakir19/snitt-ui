import { useState } from 'react';
import { Suggestion, Suggestions } from '@snitt-ui/react/suggestions';

const followUps = ['Show the orders', 'Email the supplier', 'What else is low?', 'Remind me on Friday'];

export default function SuggestionsChips() {
  const [sent, setSent] = useState<string>();

  return (
    <div className="grid gap-3">
      <Suggestions>
        {followUps.map((text) => (
          <Suggestion key={text} suggestion={text} onSelect={setSent} />
        ))}
      </Suggestions>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {sent ? `Sent: ${sent}` : ''}
      </p>
    </div>
  );
}
