import { Button } from '@snitt/react/button';
import { Separator } from '@snitt/react/separator';

export default function SeparatorLabel() {
  return (
    <div className="flex w-full max-w-xs flex-col gap-3">
      <Button>Pay with card</Button>
      <Separator>or</Separator>
      <Button variant="outline">Send an invoice</Button>
    </div>
  );
}
