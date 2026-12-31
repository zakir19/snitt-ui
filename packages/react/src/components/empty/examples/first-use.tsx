import { Button } from '@snitt-ui/react/button';
import { Empty, EmptyActions, EmptyArt, EmptyDescription, EmptyMedia, EmptyTitle } from '@snitt-ui/react/empty';
import { useState } from 'react';

export default function EmptyFirstUse() {
  const [added, setAdded] = useState(false);
  return (
    <Empty>
      <EmptyMedia>
        <EmptyArt name="start" />
      </EmptyMedia>
      <EmptyTitle>{added ? 'Fjäll jacket added' : 'No products yet'}</EmptyTitle>
      <EmptyDescription>Products you add show up here and in your shop.</EmptyDescription>
      <EmptyActions>
        <Button onClick={() => setAdded(!added)}>{added ? 'Remove it' : 'Add product'}</Button>
      </EmptyActions>
    </Empty>
  );
}
