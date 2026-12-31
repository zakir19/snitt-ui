import {
  Stepper,
  StepperDescription,
  StepperItem,
  StepperList,
  StepperTitle,
  StepperTrigger,
} from '@snitt-ui/react/stepper';

export default function StepperStates() {
  return (
    <Stepper defaultValue={3} linear={false} orientation="vertical" className="max-w-xs">
      <StepperList aria-label="Import">
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Upload file</StepperTitle>
            <StepperDescription>products.csv</StepperDescription>
          </StepperTrigger>
        </StepperItem>
        <StepperItem error>
          <StepperTrigger>
            <StepperTitle>Check columns</StepperTitle>
            <StepperDescription>Price is missing on 3 rows</StepperDescription>
          </StepperTrigger>
        </StepperItem>
        <StepperItem loading>
          <StepperTrigger>
            <StepperTitle>Import products</StepperTitle>
            <StepperDescription>128 of 240</StepperDescription>
          </StepperTrigger>
        </StepperItem>
        <StepperItem>
          <StepperTrigger>
            <StepperTitle>Publish</StepperTitle>
          </StepperTrigger>
        </StepperItem>
      </StepperList>
    </Stepper>
  );
}
