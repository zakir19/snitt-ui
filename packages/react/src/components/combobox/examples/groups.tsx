import {
  Combobox,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
} from '@snitt-ui/react/combobox';
import { Field, FieldLabel } from '@snitt-ui/react/field';

interface Customer {
  value: string;
  label: string;
  city: string;
}

const groups: { value: string; items: Customer[] }[] = [
  {
    value: 'Shops',
    items: [
      { value: 'c1', label: 'Fjällsport AB', city: 'Åre' },
      { value: 'c2', label: 'Skärgårdsboden', city: 'Vaxholm' },
      { value: 'c3', label: 'Vildmarken Outdoor', city: 'Umeå' },
    ],
  },
  {
    value: 'Clubs',
    items: [
      { value: 'c4', label: 'Göteborg Orienteering Club', city: 'Gothenburg' },
      { value: 'c5', label: 'Kebnekaise Guides', city: 'Kiruna' },
    ],
  },
];

export default function ComboboxGroups() {
  return (
    <Field className="max-w-xs">
      <FieldLabel>Customer</FieldLabel>
      <Combobox items={groups}>
        <ComboboxInput placeholder="Search customers" />
        <ComboboxContent>
          <ComboboxEmpty>No customer matches.</ComboboxEmpty>
          <ComboboxList>
            {(group: (typeof groups)[number]) => (
              <ComboboxGroup key={group.value} items={group.items}>
                <ComboboxLabel>{group.value}</ComboboxLabel>
                <ComboboxCollection>
                  {(customer: Customer) => (
                    <ComboboxItem key={customer.value} value={customer} description={customer.city}>
                      {customer.label}
                    </ComboboxItem>
                  )}
                </ComboboxCollection>
              </ComboboxGroup>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
