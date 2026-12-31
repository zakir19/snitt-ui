'use client';

import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Form, FormSubmit } from '@snitt-ui/react/form';
import { Input } from '@snitt-ui/react/input';
import { TextMorph } from '@snitt-ui/react/text-morph';

/** Stands in for your mailing list. */
const subscribe = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 900));

export interface SubscribeProps {
  email: string;
  /** The address that is on the list, once it is. */
  done: string | null;
  onEmailChange: (email: string) => void;
  onDone: (email: string) => void;
}

/** The one main action, at the foot of both the list and an article. */
export function Subscribe({ email, done, onEmailChange, onDone }: SubscribeProps) {
  return (
    <section aria-labelledby="subscribe-title" className="rounded-2xl bg-card p-6 text-card-foreground sm:p-8">
      <h2 id="subscribe-title" className="text-xl font-semibold tracking-tight text-balance">
        One note from the workshop each month
      </h2>
      <p className="mt-1 text-sm text-pretty text-muted-foreground">Care, repairs and where we have been walking. You can leave at any time.</p>
      <Form
        className="mt-5"
        onFormSubmit={async (values) => {
          await subscribe();
          onDone(String(values.email));
        }}
      >
        <Field name="email">
          <FieldLabel>Email</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              type="email"
              autoComplete="email"
              required
              size="lg"
              className="sm:flex-1"
              value={email}
              onChange={(event) => onEmailChange(event.target.value)}
            />
            {/* The second class keeps the label centred when the button is stretched on a phone. */}
            <FormSubmit size="lg">
              <TextMorph>{done === null ? 'Subscribe' : 'Subscribed'}</TextMorph>
            </FormSubmit>
          </div>
          <FieldError match="valueMissing">Write your email address.</FieldError>
          <FieldError match="typeMismatch">Add the part after @, for example nordlund.example.</FieldError>
        </Field>
      </Form>
      <p role="status" className="text-sm text-success-ink not-empty:mt-3">
        {done === null ? '' : `The next note goes to ${done}.`}
      </p>
    </section>
  );
}
