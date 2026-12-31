import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Switch } from '@snitt-ui/react/switch';

export default function SwitchSizes() {
  return (
    <div className="grid gap-3">
      <Field orientation="inline">
        <Switch size="sm" defaultChecked />
        <FieldLabel>Small, for tables</FieldLabel>
      </Field>
      <Field orientation="inline">
        <Switch defaultChecked />
        <FieldLabel>Default</FieldLabel>
      </Field>
    </div>
  );
}
