import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { MentionInput } from '@snitt-ui/react/mention-input';

const customers = [
  { id: 'c1', label: 'Elin Sjöberg', description: 'elin@sjoberg.example' },
  { id: 'c2', label: 'Oskar Nyman', description: 'oskar@nyman.example' },
  { id: 'c3', label: 'Freja Wiklund', description: 'freja@wiklund.example' },
  { id: 'c4', label: 'Henrik Åström', description: 'henrik@astrom.example' },
];

// Stands in for a request to your server.
function searchCustomers(query: string, signal: AbortSignal) {
  return new Promise<typeof customers>((resolve, reject) => {
    const timer = setTimeout(() => {
      resolve(customers.filter((customer) => customer.label.toLowerCase().includes(query.toLowerCase())));
    }, 500);
    signal.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

export default function Async() {
  return (
    <Field className="max-w-md">
      <FieldLabel>Task for the team</FieldLabel>
      <MentionInput triggers={[{ trigger: '@', label: 'Customers', items: searchCustomers }]} />
      <FieldDescription>Type @ to search all customers.</FieldDescription>
    </Field>
  );
}
