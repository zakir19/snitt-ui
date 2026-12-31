import { Button } from '@snitt-ui/react/button';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';
import { useState } from 'react';

const steps = ['Waiting to be packed', 'Packed', 'Picked up by the carrier', 'Delivered'];

export default function DescriptionListChanging() {
  const [step, setStep] = useState(0);
  return (
    <div className="flex w-full max-w-lg flex-col items-start gap-4">
      <DescriptionList>
        <DescriptionTerm>Order</DescriptionTerm>
        <DescriptionDetails>1042</DescriptionDetails>
        <DescriptionTerm>Status</DescriptionTerm>
        <DescriptionDetails>{steps[step]}</DescriptionDetails>
      </DescriptionList>
      <Button variant="outline" size="sm" onClick={() => setStep((step + 1) % steps.length)}>
        Move to next step
      </Button>
    </div>
  );
}
