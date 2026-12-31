import { Field, FieldLabel } from '@snitt/react/field';
import { TagsInput } from '@snitt/react/tags-input';

export default function EmailTagsInput() {
  return (
    <Field className="w-full max-w-sm">
      <FieldLabel>Send the invoice to</FieldLabel>
      <TagsInput
        type="email"
        max={4}
        delimiters={[',', ';', ' ']}
        defaultValue={['maja@nordlund.example']}
        placeholder="name@company.example"
        validate={(email) => (/^\S+@\S+\.\S+$/.test(email) ? null : `Write ${email} as a full address, such as name@company.example.`)}
      />
    </Field>
  );
}
