import { FilterBuilder, type FilterField, type FilterGroup } from '@snitt-ui/react/filter-builder';

const fields: FilterField[] = [
  { id: 'product', label: 'Product', type: 'text' },
  { id: 'stock', label: 'In stock', type: 'number' },
  { id: 'restocked', label: 'Restocked', type: 'date' },
];

const value: FilterGroup = {
  id: 'root',
  join: 'and',
  rules: [
    { id: 'a', field: 'product', operator: 'contains', value: 'jacket' },
    {
      id: 'g',
      join: 'or',
      rules: [
        { id: 'b', field: 'stock', operator: 'between', value: [1, 10] },
        { id: 'c', field: 'restocked', operator: 'empty' },
      ],
    },
  ],
};

export default function FilterBuilderGroups() {
  return <FilterBuilder fields={fields} defaultValue={value} className="max-w-2xl" />;
}
