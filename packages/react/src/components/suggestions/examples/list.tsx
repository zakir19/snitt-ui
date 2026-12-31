import { useState } from 'react';
import { Suggestion, Suggestions } from '@snitt-ui/react/suggestions';

export default function SuggestionsList() {
  const [asked, setAsked] = useState<string>();

  return (
    <div className="mx-auto grid w-full max-w-md gap-3">
      <Suggestions orientation="vertical">
        <Suggestion suggestion="Which orders will miss their delivery date this week?" onSelect={setAsked} />
        <Suggestion suggestion="Which products should we reorder before the winter sale?" onSelect={setAsked} />
        <Suggestion suggestion="Which invoices are more than thirty days old?" onSelect={setAsked} />
      </Suggestions>
      <p role="status" className="min-h-5 text-sm text-muted-foreground">
        {asked ? `Asked: ${asked}` : ''}
      </p>
    </div>
  );
}
