import { Button } from '@snitt-ui/react/button';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { Stepper, StepperContent, StepperItem, StepperList, StepperTitle, StepperTrigger } from '@snitt-ui/react/stepper';
import { useState, type FormEvent } from 'react';

const steps = ['Customer', 'Delivery', 'Payment'];

export default function StepperForm() {
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);

  const next = (event: FormEvent) => {
    event.preventDefault();
    if (step < steps.length) setStep(step + 1);
    else setDone(true);
  };

  return (
    <Stepper value={step} onValueChange={setStep} className="max-w-md">
      <StepperList aria-label="New order">
        {steps.map((title, index) => (
          <StepperItem key={title} completed={done || index + 1 < step}>
            <StepperTrigger>
              <StepperTitle>{title}</StepperTitle>
            </StepperTrigger>
          </StepperItem>
        ))}
      </StepperList>

      {steps.map((title, index) => (
        <StepperContent key={title} step={index + 1}>
          <form onSubmit={next} className="grid gap-3">
            <h3 className="text-base font-semibold">{title}</h3>
            {index === 0 ? (
              <>
                <Field name="name">
                  <FieldLabel>Name</FieldLabel>
                  <Input defaultValue="Noor Haddad" />
                </Field>
                <Field name="email">
                  <FieldLabel>Email</FieldLabel>
                  <Input type="email" defaultValue="noor@customer.example" />
                </Field>
              </>
            ) : null}
            {index === 1 ? (
              <Field name="address">
                <FieldLabel>Address</FieldLabel>
                <Input />
              </Field>
            ) : null}
            {index === 2 ? (
              <Field name="reference">
                <FieldLabel>Invoice reference</FieldLabel>
                <Input />
              </Field>
            ) : null}
            <div className="flex gap-2">
              {index > 0 ? (
                <Button type="button" variant="secondary" onClick={() => setStep(index)}>
                  Back
                </Button>
              ) : null}
              <Button type="submit">
                {index < steps.length - 1 ? `Continue to ${steps[index + 1]?.toLowerCase()}` : 'Create order'}
              </Button>
            </div>
            {index === 2 ? (
              <p role="status" className="text-sm text-muted-foreground">
                {done ? 'Order 4813 is created.' : null}
              </p>
            ) : null}
          </form>
        </StepperContent>
      ))}
    </Stepper>
  );
}
