import { Button } from '@snitt-ui/react/button';
import { Toggletip, ToggletipContent, ToggletipTrigger } from '@snitt-ui/react/toggletip';

export default function ToggletipLong() {
  return (
    <div className="flex justify-center pt-28">
      <Toggletip>
        <ToggletipTrigger render={<Button variant="link">What is a pre-order?</Button>} />
        <ToggletipContent>
          The customer pays now and we send the goods when they arrive from the factory. We email the date as soon as we
          know it, and they can cancel until the parcel leaves Umeå.
        </ToggletipContent>
      </Toggletip>
    </div>
  );
}
