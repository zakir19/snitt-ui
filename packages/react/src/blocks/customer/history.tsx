'use client';

import { useRef, useState } from 'react';
import { MailIcon, PackageIcon, StickyNoteIcon, Undo2Icon } from 'lucide-react';
import { Button } from '@snitt-ui/react/button';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Textarea } from '@snitt-ui/react/textarea';
import { Timeline, TimelineContent, TimelineItem, TimelineMarker, TimelineTime, TimelineTitle } from '@snitt-ui/react/timeline';
import type { Entry } from './data.ts';

const marks = { note: StickyNoteIcon, email: MailIcon, order: PackageIcon, return: Undo2Icon };

export function History({ entries, onNote }: { entries: Entry[]; onNote: (text: string) => void }) {
  const [note, setNote] = useState('');
  const [all, setAll] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const shown = all ? entries : entries.slice(0, 4);

  return (
    <section aria-labelledby="history-title" className="grid min-w-0 content-start gap-5 rounded-cut border border-transparent bg-card p-4 text-card-foreground sm:p-6">
      <h2 id="history-title" className="text-base font-semibold">
        Notes and history
      </h2>
      <Form
        className="grid gap-2"
        onFormSubmit={(values) => {
          onNote(String(values.note).trim());
          setNote('');
          // Back from the button, ready for the next one.
          field.current?.focus();
        }}
      >
        <Field name="note" validate={(value) => (String(value).trim() ? null : 'Write the note first.')}>
          <FieldLabel className="sr-only">New note</FieldLabel>
          <Textarea
            ref={field}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            minRows={2}
            placeholder="Add a note for the team"
            onKeyDown={(event) => {
              if (event.key === 'Enter' && (event.metaKey || event.ctrlKey) && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <FieldError />
        </Field>
        <FormSubmit variant="secondary" size="sm" className="justify-self-start">
          Add note
        </FormSubmit>
      </Form>
      <Timeline aria-label="History">
        {shown.map((entry) => {
          const Mark = marks[entry.kind];
          return (
            <TimelineItem key={entry.id}>
              <TimelineMarker>
                <Mark />
              </TimelineMarker>
              <TimelineTitle>{entry.title}</TimelineTitle>
              <TimelineTime dateTime={entry.at} />
              {entry.text ? <TimelineContent className="whitespace-pre-line">{entry.text}</TimelineContent> : null}
            </TimelineItem>
          );
        })}
      </Timeline>
      {entries.length > 4 ? (
        <Button variant="ghost" size="sm" className="-ms-2 justify-self-start" aria-expanded={all} onClick={() => setAll(!all)}>
          {all ? 'Show recent only' : `Show all ${entries.length}`}
        </Button>
      ) : null}
    </section>
  );
}
