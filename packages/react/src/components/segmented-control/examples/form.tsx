'use client';

import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { SegmentedControl, SegmentedControlItem } from '@snitt-ui/react/segmented-control';

export default function SegmentedControlForm() {
  const [saved, setSaved] = useState('');
  return (
    <form
      className="grid justify-items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(String(new FormData(event.currentTarget).get('delivery')));
      }}
    >
      <span id="delivery-label" className="text-sm font-medium">
        Delivery
      </span>
      <SegmentedControl name="delivery" defaultValue="Post" aria-labelledby="delivery-label">
        <SegmentedControlItem value="Post">Post</SegmentedControlItem>
        <SegmentedControlItem value="Courier">Courier</SegmentedControlItem>
        <SegmentedControlItem value="Pickup">Pickup</SegmentedControlItem>
      </SegmentedControl>
      <Button type="submit">Save delivery</Button>
      <p role="status" className="text-sm text-muted-foreground">
        {saved ? `Saved: ${saved}` : ''}
      </p>
    </form>
  );
}
