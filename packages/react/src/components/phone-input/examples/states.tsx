import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';
import { PhoneInput } from '@snitt-ui/react/phone-input';

export default function PhoneInputStates() {
  return (
    <div className="grid w-full max-w-72 gap-4">
      <Field>
        <FieldLabel>Small</FieldLabel>
        <PhoneInput size="sm" defaultValue="+46701234567" />
      </Field>
      <Field>
        <FieldLabel>Large</FieldLabel>
        <PhoneInput size="lg" defaultValue="+14155550123" />
      </Field>
      <Field invalid>
        <FieldLabel>Wrong</FieldLabel>
        <PhoneInput defaultValue="+4670" />
        <FieldError match>That number is too short. Add the rest of it.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Read only</FieldLabel>
        <PhoneInput readOnly defaultValue="+358401234567" />
      </Field>
      <Field>
        <FieldLabel>Disabled</FieldLabel>
        <PhoneInput disabled defaultValue="+4520123456" />
      </Field>
    </div>
  );
}
