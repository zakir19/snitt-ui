import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { ModelPicker } from '@snitt-ui/react/model-picker';

export default function ModelPickerForm() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Model for product texts</FieldLabel>
      <ModelPicker
        name="model"
        className="w-full"
        models={[
          { id: 'berg-writer', name: 'Berg Writer', provider: 'Berg Labs', price: '18 kr / 1M' },
          { id: 'nord-small', name: 'Nord Small', provider: 'Nordlund', price: '4 kr / 1M' },
        ]}
      />
      <FieldDescription>Used when a new product is added.</FieldDescription>
    </Field>
  );
}
