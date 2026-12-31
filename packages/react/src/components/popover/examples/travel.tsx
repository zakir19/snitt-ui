import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import {
  createPopoverHandle,
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@snitt-ui/react/popover';

const people = {
  Maja: { name: 'Maja Lindqvist', role: 'Store manager. Works Monday to Thursday.', orders: 'Handles returns and refunds.' },
  Aksel: { name: 'Aksel Berg', role: 'Warehouse.', orders: 'Packs orders placed before 14:00, and checks the deliveries that come in on Fridays.' },
  Noor: { name: 'Noor Haddad', role: 'Buyer.', orders: 'Orders stock for spring.' },
};

type Person = (typeof people)[keyof typeof people];

export default function PopoverTravel() {
  const [handle] = useState(() => createPopoverHandle<Person>());
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {Object.entries(people).map(([first, person]) => (
        <PopoverTrigger
          key={first}
          handle={handle}
          payload={person}
          render={<Button variant="secondary">{first}</Button>}
        />
      ))}
      <Popover handle={handle}>
        {({ payload }) => (
          <PopoverContent className="w-64">
            <PopoverHeader>
              <PopoverTitle>{payload?.name}</PopoverTitle>
              <PopoverDescription>{payload?.role}</PopoverDescription>
            </PopoverHeader>
            <p>{payload?.orders}</p>
          </PopoverContent>
        )}
      </Popover>
    </div>
  );
}
