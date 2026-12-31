import { Field, FieldDescription, FieldLabel } from '@snitt-ui/react/field';
import { MentionInput } from '@snitt-ui/react/mention-input';
import { PackageIcon } from 'lucide-react';

const staff = [
  { id: 'maja', label: 'Maja Lindqvist', description: 'Store manager' },
  { id: 'noor', label: 'Noor Haddad', description: 'Customer service' },
];

const orders = [
  { id: '1042', label: '1042', description: 'Elin Sjöberg, shell parka', icon: <PackageIcon aria-hidden="true" className="size-4" /> },
  { id: '1043', label: '1043', description: 'Oskar Nyman, wool socks', icon: <PackageIcon aria-hidden="true" className="size-4" /> },
];

const commands = [
  { id: 'refund', label: 'refund', description: 'Start a refund reply' },
  { id: 'delay', label: 'delay', description: 'Say the parcel is late' },
];

const replies: Record<string, string> = {
  refund: 'We have refunded your order. The money arrives within five days.',
  delay: 'Your parcel is a few days late. We are sorry about the wait.',
};

export default function Triggers() {
  return (
    <Field className="max-w-md">
      <FieldLabel>Internal note</FieldLabel>
      <MentionInput
        minRows={3}
        triggers={[
          { trigger: '@', label: 'People', items: staff },
          { trigger: '#', label: 'Orders', items: orders },
          { trigger: '/', label: 'Saved replies', items: commands, atStart: true, onSelect: (item) => replies[item.id] },
        ]}
      />
      <FieldDescription>@ for people, # for orders, / at the start for saved replies.</FieldDescription>
    </Field>
  );
}
