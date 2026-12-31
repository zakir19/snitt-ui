import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { Textarea } from '@snitt-ui/react/textarea';

export default function TextareaBasic() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Delivery note</FieldLabel>
      <Textarea name="note" placeholder="Leave the parcel with the neighbour in flat 3" />
      <FieldDescription>The driver sees this on arrival.</FieldDescription>
    </Field>
  );
}
