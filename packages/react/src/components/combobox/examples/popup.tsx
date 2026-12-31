import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  ComboboxValue,
} from '@snitt-ui/react/combobox';

const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek'];

export default function ComboboxPopup() {
  return (
    <Combobox items={staff} defaultValue="Maja Lindqvist">
      <ComboboxTrigger aria-label="Order owner" className="max-w-60">
        <ComboboxValue />
      </ComboboxTrigger>
      <ComboboxContent>
        <ComboboxInput aria-label="Search staff" placeholder="Search staff" />
        <ComboboxEmpty>Nobody by that name.</ComboboxEmpty>
        <ComboboxList>
          {(name: string) => (
            <ComboboxItem key={name} value={name}>
              {name}
            </ComboboxItem>
          )}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
