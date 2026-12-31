import { CountBadge } from '@snitt-ui/react/badge';
import { Button } from '@snitt-ui/react/button';
import { BellIcon, ShoppingBagIcon } from 'lucide-react';
import { useState } from 'react';

export default function BadgeCount() {
  const [unread, setUnread] = useState(3);
  return (
    <div className="flex flex-wrap items-center gap-5 py-2">
      <CountBadge count={unread}>
        <Button size="icon" variant="outline" aria-label="Notifications">
          <BellIcon />
        </Button>
      </CountBadge>
      <CountBadge count={128} label="More than 99 items in the cart">
        <Button size="icon" variant="secondary" aria-label="Cart">
          <ShoppingBagIcon />
        </Button>
      </CountBadge>
      <Button variant="ghost" size="sm" onClick={() => setUnread(unread + 1)}>
        New message
      </Button>
      <Button variant="ghost" size="sm" onClick={() => setUnread(0)}>
        Mark all read
      </Button>
    </div>
  );
}
