import { Listbox, ListboxItem } from '@snitt-ui/react/listbox';

export default function ListboxBasic() {
  return (
    <div className="grid max-w-xs gap-1.5">
      <p id="warehouse-title" className="text-sm font-medium">
        Ship from
      </p>
      <Listbox aria-labelledby="warehouse-title" defaultValue="gbg">
        <ListboxItem value="gbg">Gothenburg warehouse</ListboxItem>
        <ListboxItem value="sto">Stockholm warehouse</ListboxItem>
        <ListboxItem value="ume">Umeå store</ListboxItem>
        <ListboxItem value="are" disabled>
          Åre store, closed for summer
        </ListboxItem>
      </Listbox>
    </div>
  );
}
