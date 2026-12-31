'use client';

import { Rating } from '@snitt-ui/react/rating';

export default function RatingSizes() {
  return (
    <div className="grid justify-items-start gap-2">
      <Rating aria-label="Packaging" size="sm" defaultValue={3} />
      <Rating aria-label="Fit" defaultValue={3} />
      <Rating aria-label="Quality" size="lg" defaultValue={3} />
      <Rating aria-label="Support, closed for this order" disabled defaultValue={2} />
    </div>
  );
}
