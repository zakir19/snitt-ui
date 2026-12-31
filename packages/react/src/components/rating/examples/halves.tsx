'use client';

import { Rating } from '@snitt-ui/react/rating';

export default function HalfRating() {
  return <Rating aria-label="Rate the Fjäll shell jacket" allowHalf defaultValue={3.5} />;
}
