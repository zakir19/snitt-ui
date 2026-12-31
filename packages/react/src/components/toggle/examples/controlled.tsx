'use client';

import { StarIcon } from 'lucide-react';
import { useState } from 'react';
import { Toggle } from '@snitt-ui/react/toggle';

export default function ToggleControlled() {
  const [starred, setStarred] = useState(false);
  return (
    <div className="grid justify-items-start gap-2">
      <Toggle variant="primary" pressed={starred} onPressedChange={setStarred}>
        <StarIcon aria-hidden="true" className={starred ? 'fill-current' : undefined} />
        Favourite customer
      </Toggle>
      <p className="text-sm text-muted-foreground">
        {starred ? 'Maja Lindqvist is on your favourites.' : 'Maja Lindqvist is not on your favourites.'}
      </p>
    </div>
  );
}
