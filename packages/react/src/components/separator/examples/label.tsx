import { Button } from '@snitt-ui/react/button';
import { Separator } from '@snitt-ui/react/separator';

export default function SeparatorLabel() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <Button>Pay with card</Button>
      <Separator>or</Separator>
      <Button variant="outline">Send an invoice</Button>
    </div>
  );
}
