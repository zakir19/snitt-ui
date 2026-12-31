import { Stepper, StepperItem, StepperList, StepperTitle, StepperTrigger } from '@snitt-ui/react/stepper';

export default function StepperBasic() {
  return (
    <Stepper defaultValue={3} className="max-w-xl">
      <StepperList aria-label="Order 4812">
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Paid</StepperTitle>
          </StepperTrigger>
        </StepperItem>
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Packed</StepperTitle>
          </StepperTrigger>
        </StepperItem>
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Sent</StepperTitle>
          </StepperTrigger>
        </StepperItem>
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Delivered</StepperTitle>
          </StepperTrigger>
        </StepperItem>
      </StepperList>
    </Stepper>
  );
}
