import { Cascader, type CascaderNode } from '@snitt-ui/react/cascader';
import { Field, FieldLabel } from '@snitt-ui/react/field';

const countries: CascaderNode[] = [
  { value: 'se', label: 'Sweden', hasChildren: true },
  { value: 'no', label: 'Norway', hasChildren: true },
  { value: 'fi', label: 'Finland', hasChildren: true },
];

const shops: Record<string, string[]> = {
  se: ['Stockholm', 'Gothenburg', 'Umeå'],
  no: ['Oslo', 'Bergen'],
  fi: [],
};

async function loadShops(node: CascaderNode): Promise<CascaderNode[]> {
  await new Promise((resolve) => setTimeout(resolve, 600));
  return (shops[node.value] ?? []).map((city) => ({ value: city, label: city }));
}

export default function CascaderLazy() {
  return (
    <Field className="w-full max-w-xs">
      <FieldLabel>Shop</FieldLabel>
      <Cascader items={countries} loadChildren={loadShops} placeholder="Choose a shop" />
    </Field>
  );
}
