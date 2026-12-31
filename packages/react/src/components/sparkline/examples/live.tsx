import { Button } from '@snitt-ui/react/button';
import { Sparkline } from '@snitt-ui/react/sparkline';
import { useState } from 'react';

const later = [62, 57, 66, 71, 64, 75, 58, 69];

export default function Example() {
  const [days, setDays] = useState({ values: [31, 28, 40, 37, 45, 52, 33, 29, 44, 49, 47, 58], next: 0 });
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Sparkline variant="area" label="Orders, last 12 days" data={days.values} className="h-16 w-56" />
      <Button
        variant="outline"
        onClick={() =>
          setDays(({ values, next }) => ({ values: [...values.slice(1), later[next % later.length]!], next: next + 1 }))
        }
      >
        Add a day
      </Button>
    </div>
  );
}
