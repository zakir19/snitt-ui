'use client';

import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Textarea } from '@snitt-ui/react/textarea';
import { useState } from 'react';

const reply = [
  'Hi Aksel,',
  '',
  'Your fleece left our warehouse this morning.',
  'It should reach you on Friday.',
  '',
  'Kind regards,',
  'Noor at Nordlund',
].join('\n');

export default function TextareaTemplate() {
  const [text, setText] = useState('');
  return (
    <div className="grid max-w-sm justify-items-start gap-2">
      <Field className="w-full">
        <FieldLabel>Reply</FieldLabel>
        <Textarea value={text} onValueChange={setText} />
      </Field>
      <Button variant="secondary" size="sm" onClick={() => setText(text ? '' : reply)}>
        {text ? 'Clear reply' : 'Use shipping reply'}
      </Button>
    </div>
  );
}
