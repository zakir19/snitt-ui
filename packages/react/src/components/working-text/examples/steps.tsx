import { Button } from '@snitt-ui/react/button';
import { WorkingText } from '@snitt-ui/react/working-text';
import { useState } from 'react';

const steps = ['Reading order 1042', 'Checking stock in Malmö', 'Writing a reply to Elin', 'Reply ready'];

export default function WorkingTextSteps() {
  const [step, setStep] = useState(0);
  const done = step === steps.length - 1;

  return (
    <div className="grid justify-items-start gap-3">
      <p role="status" className="text-sm font-medium">
        <WorkingText active={!done}>{steps[step]}</WorkingText>
      </p>
      <Button variant="outline" size="sm" onClick={() => setStep((step + 1) % steps.length)}>
        {done ? 'Start again' : 'Next step'}
      </Button>
    </div>
  );
}
