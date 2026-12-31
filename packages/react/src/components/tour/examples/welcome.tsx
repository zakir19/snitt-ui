import { Button } from '@snitt-ui/react/button';
import { Tour, TourTrigger } from '@snitt-ui/react/tour';
import { useRef } from 'react';

export default function TourWelcome() {
  const search = useRef<HTMLInputElement>(null);
  const invite = useRef<HTMLButtonElement>(null);

  return (
    <div className="flex w-full max-w-md flex-wrap items-center gap-2">
      <input
        ref={search}
        type="search"
        aria-label="Search customers"
        placeholder="Search customers"
        className="sn-well h-9 min-w-0 flex-1 px-3 text-sm"
      />
      <Button ref={invite} variant="outline">
        Invite staff
      </Button>
      <Tour
        steps={[
          {
            title: 'Welcome to Nordlund',
            description: 'Two things to know before your first shift. It takes half a minute.',
          },
          { target: search, title: 'Find anyone', description: 'Search by name, email or order number.' },
          {
            target: invite,
            title: 'Bring the others',
            description: 'They get an email with a link that works for a week.',
          },
        ]}
      >
        <TourTrigger render={<Button variant="ghost">Take the tour</Button>} />
      </Tour>
    </div>
  );
}
