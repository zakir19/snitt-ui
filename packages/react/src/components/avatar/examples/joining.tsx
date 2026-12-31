import { Avatar, AvatarGroup } from '@snitt-ui/react/avatar';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

const staff = ['Maja Lindqvist', 'Aksel Berg', 'Noor Haddad', 'Jonas Ek', 'Elin Sund', 'Omar Nyberg'];

export default function AvatarJoining() {
  const [count, setCount] = useState(3);
  return (
    <div className="flex flex-col items-start gap-4">
      <AvatarGroup aria-label="People on this order">
        {staff.slice(0, count).map((name) => (
          <Avatar key={name} name={name} />
        ))}
      </AvatarGroup>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={count === staff.length} focusableWhenDisabled onClick={() => setCount(count + 1)}>
          Add person
        </Button>
        <Button variant="ghost" size="sm" disabled={count === 1} focusableWhenDisabled onClick={() => setCount(count - 1)}>
          Remove person
        </Button>
      </div>
    </div>
  );
}
