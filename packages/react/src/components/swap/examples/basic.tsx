import { useState } from 'react';
import { Button } from '@snitt-ui/react/button';
import { Swap } from '@snitt-ui/react/swap';

const STEPS = ['Follow shop', 'Following', 'Follow again'];

export default function SwapBasic() {
  const [step, setStep] = useState(0);
  return (
    <Button variant="secondary" onClick={() => setStep((step + 1) % STEPS.length)}>
      <Swap value={step}>{STEPS[step]}</Swap>
    </Button>
  );
}
