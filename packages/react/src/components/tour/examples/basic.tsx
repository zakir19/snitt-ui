import { Button } from '@snitt-ui/react/button';
import { Tour, TourTrigger } from '@snitt-ui/react/tour';
import { useId } from 'react';

export default function TourBasic() {
  const id = useId();
  const part = (name: string) => `${id}-${name}`;
  const at = (name: string) => () => document.getElementById(part(name));

  return (
    <div className="grid w-full max-w-md gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Orders</h3>
        <Button id={part('new')} size="sm">
          New order
        </Button>
      </div>
      <ul id={part('list')} className="grid gap-0.5">
        {[
          ['Maja Lindqvist', 'Shell jacket', 'Packed'],
          ['Aksel Berg', 'Wool socks, 3 pairs', 'Sent'],
          ['Noor Haddad', 'Trail backpack', 'New'],
        ].map(([name, item, state]) => (
          <li key={name} className="flex justify-between gap-3 rounded-sm bg-card px-3 py-2 first:rounded-t-lg last:rounded-b-lg">
            <span className="min-w-0">
              <span className="block truncate font-medium">{name}</span>
              <span className="block truncate text-muted-foreground">{item}</span>
            </span>
            <span className="shrink-0 text-muted-foreground">{state}</span>
          </li>
        ))}
      </ul>
      <p id={part('total')} className="justify-self-end text-muted-foreground">
        3 orders this morning
      </p>
      <Tour
        steps={[
          {
            target: at('new'),
            title: 'Start an order',
            description: 'For phone and shop counter sales. Web orders arrive by themselves.',
            align: 'end',
          },
          {
            target: at('list'),
            title: 'Today’s orders',
            description: 'The newest is at the bottom. Open one to print its packing slip.',
          },
          {
            target: at('total'),
            title: 'The count',
            description: 'What came in since the shop opened.',
            side: 'top',
            align: 'end',
          },
        ]}
      >
        <TourTrigger render={<Button variant="secondary" className="justify-self-start">Show me around</Button>} />
      </Tour>
    </div>
  );
}
