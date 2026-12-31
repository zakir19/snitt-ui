import { Checkbox } from '@snitt-ui/react/checkbox';
import { Field, FieldLabel } from '@snitt-ui/react/field';

export default function CheckboxStates() {
  return (
    <div className="grid max-w-sm gap-3">
      <Field orientation="inline">
        <Checkbox />
        <FieldLabel>Empty</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox defaultChecked />
        <FieldLabel>Ticked</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox indeterminate />
        <FieldLabel>Mixed</FieldLabel>
      </Field>
      <Field orientation="inline" invalid>
        <Checkbox />
        <FieldLabel>Needs an answer</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Checkbox defaultChecked readOnly />
        <FieldLabel>Read only</FieldLabel>
      </Field>
      <Field orientation="inline" disabled>
        <Checkbox />
        <FieldLabel>Disabled</FieldLabel>
      </Field>
      <Field orientation="inline" disabled>
        <Checkbox defaultChecked />
        <FieldLabel>Disabled and ticked</FieldLabel>
      </Field>
    </div>
  );
}
