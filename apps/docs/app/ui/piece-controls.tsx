import { ColorField } from './color-field.tsx';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { NativeSelect, NativeSelectOption } from '@snitt-ui/react/native-select';
import { Slider, SliderLabel, SliderValue } from '@snitt-ui/react/slider';
import { Switch } from '@snitt-ui/react/switch';
import type { PieceControl } from '../lib/data.server.ts';

export type Values = Record<string, string | number | boolean>;

/** `lineWidth` as people read it: Line width. */
const labelOf = (name: string, control: PieceControl): string => {
  if (control.label) return control.label;
  const words = name.replace(/([A-Z])/g, ' $1').toLowerCase();
  return words[0]?.toUpperCase() + words.slice(1);
};

/** The props of a piece as things you can turn while you look at it. */
export function PieceControls({ controls, values, onChange }: { controls: Record<string, PieceControl>; values: Values; onChange: (values: Values) => void }) {
  return (
    <div className="grid content-start gap-5">
      {Object.entries(controls).map(([name, control]) => {
        const label = labelOf(name, control);
        const set = (value: string | number | boolean): void => onChange({ ...values, [name]: value });
        if (control.type === 'range') {
          return (
            <Slider
              key={name}
              min={control.min}
              max={control.max}
              step={control.step}
              value={Number(values[name])}
              onValueChange={(value) => set(Array.isArray(value) ? (value[0] ?? control.value) : (value as number))}
            >
              <SliderLabel>{label}</SliderLabel>
              <SliderValue />
            </Slider>
          );
        }
        if (control.type === 'switch') {
          return (
            <Field key={name} orientation="horizontal">
              <FieldLabel>{label}</FieldLabel>
              <Switch checked={Boolean(values[name])} onCheckedChange={set} />
            </Field>
          );
        }
        if (control.type === 'choice') {
          return (
            <Field key={name}>
              <FieldLabel>{label}</FieldLabel>
              <NativeSelect value={String(values[name])} onChange={(event) => set(event.currentTarget.value)}>
                {control.options.map((option) => (
                  <NativeSelectOption key={option} value={option}>
                    {option}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </Field>
          );
        }
        if (control.type === 'color') return <ColorField key={name} label={label} value={String(values[name])} onChange={set} />;
        return (
          <Field key={name}>
            <FieldLabel>{label}</FieldLabel>
            <Input value={String(values[name])} onChange={(event) => set(event.currentTarget.value)} />
          </Field>
        );
      })}
    </div>
  );
}
