import { ClockIcon, TagIcon } from 'lucide-react';
import {
  Autocomplete,
  AutocompleteCollection,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteGroup,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteLabel,
  AutocompleteList,
} from '@snitt-ui/react/autocomplete';
import { Field, FieldLabel } from '@snitt-ui/react/field';

interface Suggestion {
  value: string;
  about: string;
}

const groups: { value: string; items: Suggestion[] }[] = [
  {
    value: 'Recent',
    items: [
      { value: 'Order 1043', about: 'Maja Lindqvist, opened today' },
      { value: 'Order 1041', about: 'Aksel Berg, opened on Monday' },
    ],
  },
  {
    value: 'Products',
    items: [
      { value: 'Fjäll shell jacket', about: '24 in stock' },
      { value: 'Skog wool sweater', about: '8 in stock' },
      { value: 'Berg hiking boots', about: 'Sold out' },
    ],
  },
];

export default function AutocompleteGroups() {
  return (
    <Field className="max-w-xs">
      <FieldLabel>Find</FieldLabel>
      <Autocomplete items={groups} itemToStringValue={(suggestion: Suggestion) => suggestion.value} openOnInputClick>
        <AutocompleteInput placeholder="Order or product" />
        <AutocompleteContent>
          <AutocompleteEmpty>Nothing found. Press Enter to search everywhere.</AutocompleteEmpty>
          <AutocompleteList>
            {(group: (typeof groups)[number]) => (
              <AutocompleteGroup key={group.value} items={group.items}>
                <AutocompleteLabel>{group.value}</AutocompleteLabel>
                <AutocompleteCollection>
                  {(suggestion: Suggestion) => (
                    <AutocompleteItem key={suggestion.value} value={suggestion} description={suggestion.about}>
                      {group.value === 'Recent' ? <ClockIcon aria-hidden="true" /> : <TagIcon aria-hidden="true" />}
                      {suggestion.value}
                    </AutocompleteItem>
                  )}
                </AutocompleteCollection>
              </AutocompleteGroup>
            )}
          </AutocompleteList>
        </AutocompleteContent>
      </Autocomplete>
    </Field>
  );
}
