import { Avatar } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { DropdownMenuItem } from '@snitt-ui/react/dropdown-menu';
import { OverflowList, OverflowListCount, OverflowListItem } from '@snitt-ui/react/overflow-list';

const people = [
  'Maja Lindqvist',
  'Aksel Berg',
  'Noor Haddad',
  'Jonas Ek',
  'Elin Sandberg',
  'Omar Nyström',
  'Saga Holm',
  'Viktor Lund',
  'Ida Ström',
  'Leo Nyman',
];

export default function OverflowListPeople() {
  return (
    <div className="w-full max-w-64 min-w-0">
      <OverflowList
        role="list"
        aria-label="Packing today"
        more={
          <Button variant="secondary" size="icon" className="size-10 rounded-full">
            <OverflowListCount />
          </Button>
        }
      >
        {people.map((name) => (
          <OverflowListItem key={name} menu={<DropdownMenuItem>{name}</DropdownMenuItem>}>
            <Avatar name={name} />
          </OverflowListItem>
        ))}
      </OverflowList>
    </div>
  );
}
