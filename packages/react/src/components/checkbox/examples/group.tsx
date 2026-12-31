import { Checkbox, CheckboxGroup } from '@snitt-ui/react/checkbox';
import { Field, FieldLabel, FieldLegend, FieldSet } from '@snitt-ui/react/field';

export default function CheckboxGroupExample() {
  return (
    <FieldSet className="max-w-sm" render={<CheckboxGroup defaultValue={['email']} />}>
      <FieldLegend>Tell me about my order by</FieldLegend>
      <Field orientation="inline">
        <Checkbox value="email" />
        <FieldLabel>Email</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox value="sms" />
        <FieldLabel>Text message</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox value="post" />
        <FieldLabel>Letter</FieldLabel>
      </Field>
    </FieldSet>
  );
}
