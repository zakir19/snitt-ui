import { Button } from '@snitt-ui/react/button';
import { Progress, ProgressLabel, ProgressValue } from '@snitt-ui/react/progress';
import { useState } from 'react';

export default function ProgressSegments() {
  const [step, setStep] = useState(2);
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Progress value={step} max={5} segments={5} format={{ style: 'decimal' }} getAriaValueText={() => `Step ${step} of 5`}>
        <ProgressLabel>Set up your shop</ProgressLabel>
        <ProgressValue>{() => `${step} of 5`}</ProgressValue>
      </Progress>
      <Button variant="outline" size="sm" className="justify-self-start" onClick={() => setStep(step === 5 ? 0 : step + 1)}>
        {step === 5 ? 'Start over' : 'Finish step'}
      </Button>
    </div>
  );
}
