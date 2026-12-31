import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { TagsInput } from '@snitt-ui/react/tags-input';

export default function BasicTagsInput() {
  return (
    <Field name="tags" className="w-full max-w-sm">
      <FieldLabel>Product tags</FieldLabel>
      <TagsInput defaultValue={['wool', 'winter']} placeholder="Add a tag" />
      <FieldDescription>Press Enter or type a comma after each one.</FieldDescription>
    </Field>
  );
}
