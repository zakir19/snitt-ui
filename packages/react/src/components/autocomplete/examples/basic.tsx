import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
} from '@snitt-ui/react/autocomplete';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

const materials = [
  'Merino wool',
  'Recycled polyester',
  'Recycled nylon',
  'Organic cotton',
  'Waxed cotton',
  'Full grain leather',
  'Duck down',
  'Hemp canvas',
];

export default function AutocompleteBasic() {
  return (
    <Field className="max-w-xs">
      <FieldLabel>Main material</FieldLabel>
      <Autocomplete items={materials}>
        <AutocompleteInput placeholder="Wool, cotton, something new" />
        <AutocompleteContent>
          <AutocompleteList>
            {(material: string) => (
              <AutocompleteItem key={material} value={material}>
                {material}
              </AutocompleteItem>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
      <FieldDescription>Write your own if it is not suggested.</FieldDescription>
    </Field>
  );
}
