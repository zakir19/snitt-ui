import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { Textarea } from '@snitt-ui/react/textarea';

export default function TextareaStates() {
  return (
    <div className="grid max-w-sm gap-5">
      <Field invalid>
        <FieldLabel>Reason for return</FieldLabel>
        <Textarea minRows={2} defaultValue="Too big" />
        <FieldError match>Write at least ten characters so we can help.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Order history note</FieldLabel>
        <Textarea minRows={2} readOnly defaultValue="Exchanged size M for size S on 3 June." />
      </Field>
      <Field disabled>
        <FieldLabel>Gift message</FieldLabel>
        <Textarea minRows={2} placeholder="Gift wrapping is off for this order" />
      </Field>
    </div>
  );
}
