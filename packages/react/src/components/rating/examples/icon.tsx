'use client';

import { Rating } from '@snitt-ui/react/rating';
import { HeartIcon } from 'lucide-react';

export default function HeartRating() {
  return (
    <Rating
      aria-label="How much did you like it"
      icon={<HeartIcon />}
      labels={{ value: { one: '{value} of {count} heart', other: '{value} of {count} hearts' } }}
      defaultValue={4}
    />
  );
}
