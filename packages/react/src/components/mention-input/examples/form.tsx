import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { MentionInput, parseMentions } from '@snitt-ui/react/mention-input';
import { useState } from 'react';

const staff = [
  { id: 'maja', label: 'Maja Lindqvist' },
  { id: 'aksel', label: 'Aksel Berg' },
  { id: 'jonas', label: 'Jonas Ek' },
];

export default function Form() {
  const [told, setTold] = useState('');

  return (
    <form
      className="grid w-full max-w-md gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        const note = String(new FormData(event.currentTarget).get('note'));
        const names = parseMentions(note).mentions.map((mention) => mention.label);
        setTold(names.length ? `Saved. Notified ${names.join(', ')}.` : 'Saved. Nobody was mentioned.');
      }}
    >
      <Field>
        <FieldLabel>Handover note</FieldLabel>
        <MentionInput name="note" required triggers={[{ trigger: '@', label: 'People', items: staff }]} />
        <FieldError match="valueMissing">Write what the next shift needs to know.</FieldError>
      </Field>
      <Button type="submit" className="justify-self-start">
        Save note
      </Button>
      <p role="status" className="text-sm text-muted-foreground">
        {told}
      </p>
    </form>
  );
}
