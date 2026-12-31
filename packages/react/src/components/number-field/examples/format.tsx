import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { NumberField } from '@snitt-ui/react/number-field';

export default function NumberFieldFormat() {
  return (
    <FieldGroup className="max-w-48">
      <Field>
        <FieldLabel>Price of Fjäll shell jacket</FieldLabel>
        <NumberField
          className="w-48"
          defaultValue={2495}
          min={0}
          step={10}
          largeStep={100}
          format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
        />
      </Field>
      <Field>
        <FieldLabel>Discount</FieldLabel>
        <NumberField defaultValue={0.15} min={0} max={0.5} step={0.05} format={{ style: 'percent' }} />
      </Field>
      <Field>
        <FieldLabel>Parcel weight</FieldLabel>
        <NumberField
          defaultValue={1.2}
          min={0}
          step={0.1}
          format={{ style: 'unit', unit: 'kilogram', minimumFractionDigits: 1 }}
        />
      </Field>
    </FieldGroup>
  );
}
