import { Field, FieldDescription, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Switch } from '@snitt-ui/react/switch';

export default function SwitchBasic() {
  return (
    <FieldGroup className="max-w-md">
      <Field orientation="horizontal">
        <FieldLabel>Order emails</FieldLabel>
        <FieldDescription>A receipt and a note when the parcel ships.</FieldDescription>
        <Switch defaultChecked />
      </Field>
      <Field orientation="horizontal">
        <FieldLabel>Restock alerts</FieldLabel>
        <FieldDescription>When a jacket you saved is back.</FieldDescription>
        <Switch />
      </Field>
    </FieldGroup>
  );
}
