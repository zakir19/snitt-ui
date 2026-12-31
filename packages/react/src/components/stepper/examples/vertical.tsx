import { Button } from '@snitt-ui/react/button';
import {
  Stepper,
  StepperContent,
  StepperDescription,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from '@snitt-ui/react/stepper';
import { useState } from 'react';

const steps = [
  { title: 'Add products', hint: 'At least one', body: 'Pick what you sell from the supplier list.' },
  { title: 'Set prices', hint: 'In kronor', body: 'Start from the suggested price and change what you like.' },
  { title: 'Open the shop', hint: 'You can close it again', body: 'Customers can order as soon as you open.' },
];

export default function StepperVertical() {
  const [step, setStep] = useState(1);
  return (
    <Stepper value={step} onValueChange={setStep} orientation="vertical" className="max-w-sm">
      <StepperList aria-label="Set up your shop">
        {steps.map(({ title, hint, body }, index) => (
          <StepperItem key={title}>
            <StepperTrigger>
              <StepperTitle>{title}</StepperTitle>
              <StepperDescription>{hint}</StepperDescription>
            </StepperTrigger>
            <StepperContent>
              <p className="mb-3 text-sm">{body}</p>
              <Button size="sm" onClick={() => setStep(index === steps.length - 1 ? 1 : index + 2)}>
                {index === steps.length - 1 ? 'Start over' : 'Continue'}
              </Button>
            </StepperContent>
          </StepperItem>
        ))}
      </StepperList>
    </Stepper>
  );
}
