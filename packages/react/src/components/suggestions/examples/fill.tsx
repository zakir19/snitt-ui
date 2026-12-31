import { useRef, useState } from 'react';
import { Input } from '@snitt-ui/react/input';
import { Suggestion, Suggestions } from '@snitt-ui/react/suggestions';

export default function SuggestionsFill() {
  const [text, setText] = useState('');
  const field = useRef<HTMLInputElement>(null);

  function fill(words: string) {
    setText(words);
    field.current?.focus();
  }

  return (
    <div className="mx-auto grid w-full max-w-md gap-2">
      <Suggestions>
        <Suggestion suggestion="Write to Aksel about order 4821" onSelect={fill}>
          Write to a customer
        </Suggestion>
        <Suggestion suggestion="Draft a reorder of green rain jackets" onSelect={fill}>
          Draft a reorder
        </Suggestion>
      </Suggestions>
      <Input ref={field} aria-label="Message" placeholder="Ask anything" value={text} onValueChange={setText} />
    </div>
  );
}
