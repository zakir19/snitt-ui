import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerContent,
  ColorPickerContrast,
  ColorPickerInput,
  ColorPickerSliders,
  ColorPickerTrigger,
} from '@snitt/react/color-picker';
import { Field, FieldLabel } from '@snitt/react/field';

export default function ColorPickerTextColour() {
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Price text colour</FieldLabel>
      <ColorPicker defaultValue="#b4482f"
      >
        <ColorPickerTrigger />
        <ColorPickerContent>
          <ColorPickerArea />
          <ColorPickerSliders />
          <ColorPickerInput />
          <ColorPickerContrast against="#f6f3ec"
          />
        </ColorPickerContent>
      </ColorPicker>
    </Field>
  );
}
