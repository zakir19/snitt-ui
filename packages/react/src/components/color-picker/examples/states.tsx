import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from '@snitt-ui/react/color-picker';
import { Field, FieldError, FieldLabel } from '@snitt-ui/react/field';

const colors = {
  fjord: '#1f55d6',
  cloudberry: '#d99a21',
  chalk: '#f3efe4',
  granite: '#3b3f45',
};

export default function ColorPickerStates() {
  return (
    <div className="grid w-full max-w-64 gap-4">
      <Field>
        <FieldLabel>Small</FieldLabel>
        <ColorPicker defaultValue={colors.fjord}>
          <ColorPickerTrigger size="sm" />
          <ColorPickerContent />
        </ColorPicker>
      </Field>
      <Field>
        <FieldLabel>Large, with its own words</FieldLabel>
        <ColorPicker defaultValue={colors.cloudberry}>
          <ColorPickerTrigger size="lg">Cloudberry</ColorPickerTrigger>
          <ColorPickerContent />
        </ColorPicker>
      </Field>
      <Field>
        <FieldLabel>Too light</FieldLabel>
        <ColorPicker defaultValue={colors.chalk} invalid>
          <ColorPickerTrigger />
          <ColorPickerContent />
        </ColorPicker>
        <FieldError match>Choose a darker colour, so the text can be read.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Set by the brand</FieldLabel>
        <ColorPicker defaultValue={colors.granite} disabled>
          <ColorPickerTrigger />
          <ColorPickerContent />
        </ColorPicker>
      </Field>
    </div>
  );
}
