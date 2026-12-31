'use client';

import { ColorPicker, ColorPickerContent, ColorPickerTrigger } from '@snitt-ui/react/color-picker';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { useState } from 'react';

export default function ColorPickerSeeThrough() {
  const [tint, setTint] = useState('rgba(31, 85, 214, 0.45)');
  return (
    <Field className="w-full max-w-64">
      <FieldLabel>Banner tint</FieldLabel>
      <ColorPicker alpha format="rgb" value={tint} onValueChange={setTint}>
        <ColorPickerTrigger />
        <ColorPickerContent />
      </ColorPicker>
      <FieldDescription>Laid over the photo so the headline stands out.</FieldDescription>
    </Field>
  );
}
