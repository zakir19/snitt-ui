import { Listbox, ListboxGroup, ListboxItem, ListboxLabel } from '@snitt-ui/react/listbox';

export default function ListboxGroups() {
  return (
    <Listbox multiple aria-label="Who gets the low stock email" defaultValue={['maja', 'aksel']} className="max-h-80 max-w-xs">
      <ListboxGroup>
        <ListboxLabel>Warehouse</ListboxLabel>
        <ListboxItem value="maja" description="maja@nordlund.example">
          Maja Lindqvist
        </ListboxItem>
        <ListboxItem value="aksel" description="aksel@nordlund.example">
          Aksel Berg
        </ListboxItem>
      </ListboxGroup>
      <ListboxGroup>
        <ListboxLabel>Shop</ListboxLabel>
        <ListboxItem value="noor" description="noor@nordlund.example">
          Noor Haddad
        </ListboxItem>
        <ListboxItem value="jonas" description="jonas@nordlund.example">
          Jonas Ek
        </ListboxItem>
      </ListboxGroup>
    </Listbox>
  );
}
