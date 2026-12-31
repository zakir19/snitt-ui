import { useRef, useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@snitt-ui/react/alert-dialog';
import { Button } from '@snitt-ui/react/button';

export default function AlertDialogAsync() {
  const attempts = useRef(0);
  const [sent, setSent] = useState(false);

  // Stands in for your server. The first try fails, so you can see both ends.
  const refund = () =>
    new Promise<void>((resolve, reject) => {
      attempts.current += 1;
      setTimeout(() => {
        if (attempts.current === 1) reject(new Error('Payment provider did not answer'));
        else {
          setSent(true);
          resolve();
        }
      }, 1200);
    });

  return (
    <div className="flex flex-wrap items-center gap-3">
      <AlertDialog>
        <AlertDialogTrigger render={<Button variant="secondary">Refund order</Button>} />
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Refund 1 240 kr to Aksel Berg?</AlertDialogTitle>
            <AlertDialogDescription>The money goes back to the card used for order 5821.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel />
            <AlertDialogAction onClick={refund}>Send refund</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p role="status" className="text-sm text-muted-foreground">
        {sent ? 'Refund sent.' : ''}
      </p>
    </div>
  );
}
