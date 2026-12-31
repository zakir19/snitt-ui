import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@snitt-ui/react/select';

const carriers = [
  { value: 'postnord', label: 'PostNord' },
  { value: 'dhl', label: 'DHL' },
  { value: 'bring', label: 'Bring' },
  { value: 'instabox', label: 'Instabox' },
  { value: 'pickup', label: 'Pick up in the store' },
];

export default function SelectBasic() {
  return (
    <Field className="max-w-xs">
      <FieldLabel nativeLabel={false}>
        Carrier
      </FieldLabel>
      <Select items={carriers}>
        <SelectTrigger>
          <SelectValue placeholder="Pick a carrier" />
        </SelectTrigger>
        <SelectContent>
          {carriers.map((carrier) => (
            <SelectItem key={carrier.value} value={carrier.value}>
              {carrier.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
