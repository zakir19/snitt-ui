import { Button } from '@snitt-ui/react/button';
import { Tour } from '@snitt-ui/react/tour';
import { useRef, useState } from 'react';

export default function TourControlled() {
  const stock = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(false);

  return (
    <div className="flex w-full max-w-sm flex-col items-start gap-3">
      <Button ref={stock} variant="outline">
        Count stock
      </Button>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        What is new
      </Button>
      <p className="text-muted-foreground">{seen ? 'You have seen what is new.' : 'One new thing since last week.'}</p>
      <Tour
        open={open}
        onOpenChange={setOpen}
        onFinish={() => setSeen(true)}
        steps={[
          {
            target: stock,
            title: 'Count with your phone',
            description: 'Scan a shelf label and type how many are left.',
            side: 'bottom',
            align: 'start',
          },
        ]}
      />
    </div>
  );
}
