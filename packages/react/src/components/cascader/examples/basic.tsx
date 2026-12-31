import { Cascader, type CascaderNode } from '@snitt-ui/react/cascader';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

const places: CascaderNode[] = [
  {
    value: 'se',
    label: 'Sweden',
    children: [
      {
        value: 'ab',
        label: 'Stockholm',
        children: [
          { value: 'sthlm', label: 'Stockholm city' },
          { value: 'solna', label: 'Solna' },
          { value: 'nacka', label: 'Nacka' },
        ],
      },
      {
        value: 'o',
        label: 'Västra Götaland',
        children: [
          { value: 'gbg', label: 'Gothenburg' },
          { value: 'boras', label: 'Borås' },
        ],
      },
      { value: 'ac', label: 'Västerbotten', children: [{ value: 'umea', label: 'Umeå' }] },
    ],
  },
  {
    value: 'no',
    label: 'Norway',
    children: [
      { value: 'oslo', label: 'Oslo', children: [{ value: 'oslo-city', label: 'Oslo city' }] },
      { value: 'vestland', label: 'Vestland', children: [{ value: 'bergen', label: 'Bergen' }] },
    ],
  },
  { value: 'dk', label: 'Denmark', disabled: true },
];

export default function CascaderBasic() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Pick up in</FieldLabel>
      <Cascader items={places} defaultValue={['se', 'ab', 'solna']} name="city" />
      <FieldDescription>We pack your order at the nearest shop.</FieldDescription>
    </Field>
  );
}
