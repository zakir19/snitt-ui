import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';

const staff = [
  { value: 'maja', label: 'Maja Lindqvist' },
  { value: 'aksel', label: 'Aksel Berg' },
  { value: 'noor', label: 'Noor Haddad' },
  { value: 'jonas', label: 'Jonas Ek' },
];

export default function SelectMultiple() {
  return (
    <Field className="max-w-xs">
      <FieldLabel nativeLabel={false}>
        Packing today
      </FieldLabel>
      <Select items={staff} multiple defaultValue={['maja', 'noor']}>
        <SelectTrigger>
          <SelectValue limit={2} placeholder="Nobody yet" />
        </SelectTrigger>
        <SelectContent>
          {staff.map((person) => (
            <SelectItem key={person.value} value={person.value}>
              {person.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <FieldDescription>They see today’s pick list.</FieldDescription>
    </Field>
  );
}
