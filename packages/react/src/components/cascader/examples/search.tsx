import { Cascader, type CascaderNode } from '@snitt-ui/react/cascader';
import { Field, FieldLabel } from '@snitt-ui/react/field';

const catalogue: CascaderNode[] = [
  {
    value: 'clothes',
    label: 'Clothes',
    children: [
      {
        value: 'jackets',
        label: 'Jackets',
        children: [
          { value: 'shell', label: 'Shell jackets' },
          { value: 'down', label: 'Down jackets' },
        ],
      },
      {
        value: 'trousers',
        label: 'Trousers',
        children: [
          { value: 'hiking', label: 'Hiking trousers' },
          { value: 'rain', label: 'Rain trousers' },
        ],
      },
    ],
  },
  {
    value: 'gear',
    label: 'Gear',
    children: [
      { value: 'tents', label: 'Tents' },
      { value: 'packs', label: 'Backpacks' },
      { value: 'bottles', label: 'Bottles' },
    ],
  },
];

export default function CascaderSearch() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Category</FieldLabel>
      <Cascader items={catalogue} searchable selectable="any" placeholder="Choose a category" />
    </Field>
  );
}
