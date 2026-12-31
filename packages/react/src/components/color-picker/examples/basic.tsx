import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerInput,
  ColorPickerSliders,
  ColorPickerSwatches,
  ColorPickerTrigger,
} from '@snitt-ui/react/color-picker';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

const colors = [
  { value: '#2f5d50', label: 'Moss' },
  { value: '#1f55d6', label: 'Fjord' },
  { value: '#b4482f', label: 'Rowan' },
  { value: '#d99a21', label: 'Cloudberry' },
  { value: '#6b4c7a', label: 'Heather' },
  { value: '#3b3f45', label: 'Granite' },
];

export default function ColorPickerBasic() {
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Label colour</FieldLabel>
      <ColorPicker name="labelColor" defaultValue="#2f5d50"
      >
        <ColorPickerTrigger />
        <ColorPickerContent>
          <ColorPickerArea />
          <ColorPickerSliders />
          <ColorPickerInput />
          <ColorPickerSwatches colors={colors} />
        </ColorPickerContent>
      </ColorPicker>
      <FieldDescription>Printed on the hang tag of every jacket.</FieldDescription>
    </Field>
  );
}
