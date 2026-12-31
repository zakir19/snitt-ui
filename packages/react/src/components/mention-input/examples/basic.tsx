import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { MentionInput } from '@snitt-ui/react/mention-input';

const staff = [
  { id: 'maja', label: 'Maja Lindqvist', description: 'Store manager' },
  { id: 'aksel', label: 'Aksel Berg', description: 'Warehouse' },
  { id: 'noor', label: 'Noor Haddad', description: 'Customer service' },
  { id: 'jonas', label: 'Jonas Ek', description: 'Purchasing' },
];

export default function Basic() {
  return (
    <Field className="max-w-md">
      <FieldLabel>Comment on order 1042</FieldLabel>
      <MentionInput
        placeholder="Write a note"
        defaultValue="@[Aksel Berg](aksel) the parka is back in stock. "
        triggers={[{ trigger: '@', label: 'People', items: staff }]}
      />
      <FieldDescription>Type @ to mention a colleague.</FieldDescription>
    </Field>
  );
}
