import { Avatar } from '@snitt-ui/react/avatar';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@snitt-ui/react/item';
import { ChevronRightIcon } from 'lucide-react';

const staff = [
  { name: 'Maja Lindqvist', role: 'Store manager' },
  { name: 'Aksel Berg', role: 'Warehouse' },
  { name: 'Noor Haddad', role: 'Customer service' },
];

export default function ItemLinks() {
  return (
    <ItemGroup className="max-w-md" aria-label="Staff">
      {staff.map((person) => (
        <Item key={person.name} render={<a href={`#${person.name.split(' ')[0]?.toLowerCase()}`} />}>
          <ItemMedia>
            <Avatar name={person.name} aria-hidden="true" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{person.name}</ItemTitle>
            <ItemDescription>{person.role}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <ChevronRightIcon aria-hidden="true" className="size-4 text-muted-foreground rtl:-scale-x-100" />
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}
