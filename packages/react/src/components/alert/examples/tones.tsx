import { Alert, AlertDescription, AlertTitle } from '@snitt-ui/react/alert';

const TONES = [
  ['neutral', 'Draft', 'Nobody else can see this order yet.'],
  ['info', 'Price list updated', 'New prices apply to orders from Monday.'],
  ['success', 'Payment received', 'Invoice 2031 is paid in full.'],
  ['warning', 'Stock is low', 'Only 2 Fjäll jackets are left in size M.'],
  ['destructive', 'Card declined', 'Ask Noor Haddad for another card, then try again.'],
] as const;

export default function AlertTones() {
  return (
    <div className="grid w-full max-w-md gap-3">
      {TONES.map(([tone, title, text]) => (
        <Alert key={tone} tone={tone}>
          <AlertTitle>{title}</AlertTitle>
          <AlertDescription>{text}</AlertDescription>
        </Alert>
      ))}
    </div>
  );
}
