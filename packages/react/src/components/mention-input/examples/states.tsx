import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { MentionInput } from '@snitt-ui/react/mention-input';

const triggers = [{ trigger: '@', items: [{ id: 'maja', label: 'Maja Lindqvist' }] }];
const note = 'Checked by @[Maja Lindqvist](maja).';

export default function States() {
  return (
    <div className="grid w-full max-w-md gap-5">
      <Field disabled>
        <FieldLabel>Disabled</FieldLabel>
        <MentionInput minRows={1} disabled defaultValue={note} triggers={triggers} />
      </Field>
      <Field>
        <FieldLabel>Read only</FieldLabel>
        <MentionInput minRows={1} readOnly defaultValue={note} triggers={triggers} />
      </Field>
      <Field invalid>
        <FieldLabel>With an error</FieldLabel>
        <MentionInput minRows={1} triggers={triggers} />
        <FieldError match>Mention who should pack the order.</FieldError>
      </Field>
    </div>
  );
}
