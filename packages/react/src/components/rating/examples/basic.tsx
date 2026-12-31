'use client';

import { Rating } from '@snitt-ui/react/rating';
import { useState } from 'react';

const words = ['Not rated yet', 'Poor', 'Not great', 'Fine', 'Good', 'Excellent'];

export default function BasicRating() {
  const [score, setScore] = useState(0);
  return (
    <div className="grid gap-1">
      <p id="order-rating" className="m-0 text-sm font-medium">
        How was your order?
      </p>
      <Rating aria-labelledby="order-rating" value={score} onValueChange={setScore} />
      <p className="m-0 text-sm text-muted-foreground">{words[score]}</p>
    </div>
  );
}
