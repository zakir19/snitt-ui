import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useState } from 'react';

export default function EmptyError() {
  const [tries, setTries] = useState(0);
  return (
    <Empty key={tries}>
      <EmptyMedia>
        <EmptyArt name="error" />
      </EmptyMedia>
      <EmptyTitle>Invoices did not load</EmptyTitle>
      <EmptyDescription>Check your connection, then try again.</EmptyDescription>
      <EmptyActions>
        {/* The block is drawn again after each try, so the new button takes the focus back. */}
        <Button variant="outline" autoFocus={tries > 0} onClick={() => setTries(tries + 1)}>
          Try again
        </Button>
      </EmptyActions>
    </Empty>
  );
}
