import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from '@snitt-ui/react/combobox';
import { Field, FieldLabel } from '@snitt-ui/react/field';

const products = [
  'Fjäll shell jacket',
  'Fjäll shell trousers',
  'Skog wool sweater',
  'Skog wool socks',
  'Vind fleece vest',
  'Berg hiking boots',
  'Å rain cape',
  'Norr down parka',
];

export default function ComboboxBasic() {
  return (
    <Field className="max-w-xs">
      <FieldLabel>Product</FieldLabel>
      <Combobox items={products}>
        <ComboboxInput placeholder="Search products" />
        <ComboboxContent>
          <ComboboxEmpty>No product matches. Try a shorter word.</ComboboxEmpty>
          <ComboboxList>
            {(product: string) => (
              <ComboboxItem key={product} value={product}>
                {product}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
    </Field>
  );
}
