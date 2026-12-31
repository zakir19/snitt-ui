import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Textarea } from '@snitt-ui/react/textarea';

export default function TextareaCounter() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Product summary</FieldLabel>
      <Textarea
        counter
        maxLength={120}
        defaultValue="A light shell jacket for wet autumn walks, with taped seams and a hood that fits over a hat."
      />
    </Field>
  );
}
