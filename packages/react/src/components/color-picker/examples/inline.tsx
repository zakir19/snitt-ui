'use client';

import {
  ColorPicker,
  ColorPickerArea,
  ColorPickerInput,
  ColorPickerPanel,
  ColorPickerSliders,
  ColorPickerSwatches,
} from '@snitt-ui/react/color-picker';
import { useState } from 'react';

const colors = ['#2f5d50', '#1f55d6', '#b4482f', '#d99a21', '#6b4c7a'];

export default function ColorPickerOnThePage() {
  const [color, setColor] = useState('oklch(0.435 0.059 175)');
  return (
    <div className="grid w-full max-w-64 gap-3 rounded-xl bg-card p-3">
      <ColorPicker format="oklch" value={color} onValueChange={setColor}>
        <ColorPickerPanel className="w-full">
          <ColorPickerArea />
          <ColorPickerSliders />
          <ColorPickerInput defaultFormat="oklch" />
          <ColorPickerSwatches colors={colors} />
        </ColorPickerPanel>
      </ColorPicker>
      <output className="text-sm wrap-anywhere text-muted-foreground" dir="ltr">
        {color}
      </output>
    </div>
  );
}
