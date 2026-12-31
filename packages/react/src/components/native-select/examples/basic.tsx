import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { NativeSelect, NativeSelectOption } from '@snitt-ui/react/native-select';

export default function NativeSelectBasic() {
  return (
    <Field className="max-w-xs">
      <FieldLabel>Country</FieldLabel>
      <NativeSelect name="country" autoComplete="country" defaultValue="">
        <NativeSelectOption value="">Pick a country</NativeSelectOption>
        <NativeSelectOption value="SE">Sweden</NativeSelectOption>
        <NativeSelectOption value="NO">Norway</NativeSelectOption>
        <NativeSelectOption value="DK">Denmark</NativeSelectOption>
        <NativeSelectOption value="FI">Finland</NativeSelectOption>
      </NativeSelect>
      <FieldDescription>Decides the carriers you can pick.</FieldDescription>
    </Field>
  );
}
