import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
  ComboboxValue,
} from '@snitt-ui/react/combobox';
import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';

const tags = ['Waterproof', 'Wool', 'Recycled', 'Winter', 'Summer', 'Children', 'New', 'Sale'];

export default function ComboboxMultiple() {
  return (
    <Field className="max-w-sm">
      <FieldLabel>Product tags</FieldLabel>
      <Combobox items={tags} multiple defaultValue={['Waterproof', 'Winter']}>
        <ComboboxChips>
          <ComboboxValue>
            {(chosen: string[]) => (
              <>
                {chosen.map((tag) => (
                  <ComboboxChip key={tag}>{tag}</ComboboxChip>
                ))}
                <ComboboxChipsInput placeholder={chosen.length ? '' : 'Add a tag'} />
              </>
            )}
          </ComboboxValue>
        </ComboboxChips>
        <ComboboxContent>
          <ComboboxEmpty>No tag matches.</ComboboxEmpty>
          <ComboboxList>
            {(tag: string) => (
              <ComboboxItem key={tag} value={tag}>
                {tag}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      <FieldDescription>Shoppers can filter the shop by these.</FieldDescription>
    </Field>
  );
}
