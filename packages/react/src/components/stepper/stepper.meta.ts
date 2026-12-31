import { defineMeta } from '../../meta.ts';

export default defineMeta({
  title: 'Stepper',
  category: 'navigation',
  summary: 'Shows the steps of a task, which one you are on and which are done.',
  aliases: ['Steps', 'Wizard', 'ProgressSteps', 'Timeline'],
  anatomy: `<Stepper value={step} onValueChange={setStep}>
  <StepperList>
    <StepperItem>
      <StepperTrigger>
        <StepperTitle>Customer</StepperTitle>
        <StepperDescription>Who it is for</StepperDescription>
      </StepperTrigger>
    </StepperItem>
  </StepperList>
  <StepperContent step={1} />
</Stepper>`,
  parts: [
    'Stepper',
    'StepperList',
    'StepperItem',
    'StepperTrigger',
    'StepperIndicator',
    'StepperTitle',
    'StepperDescription',
    'StepperContent',
  ],
  motion:
    'The line runs to the next step like a blade, the number behind turns into a drawn tick, and the step you reach comes loose. The page slides the way you went.',
  examples: [
    { id: 'basic', title: 'Where an order is' },
    {
      id: 'form',
      title: 'A form in three steps',
      description: 'The panel slides the way you go and focus moves to its heading. What was typed stays.',
    },
    { id: 'vertical', title: 'Vertical', description: 'Put `StepperContent` inside its item and it opens under the step.' },
    { id: 'states', title: 'Waiting and failed' },
  ],
  keyboard: [
    { keys: ['Tab'], does: 'Moves between the steps and the content.' },
    { keys: ['Enter', 'Space'], does: 'Goes to the focused step when it can be reached.' },
  ],
  accessibility: {
    handled: [
      'The steps are an ordered list and the current one is marked as the current step.',
      'Completed, waiting and failed steps say so in words and show a mark, not only a colour.',
      'Steps that cannot be reached yet stay focusable and say they are unavailable.',
      'On a step change focus moves to the heading of the new content.',
    ],
    yours: ['Check each step before moving on, and keep what was entered.'],
  },
  usage: {
    use: ['A task that has to happen in a few ordered steps, such as checkout or onboarding.'],
    avoid: ['Switching between views in any order. Use Tabs.', 'How far a single job has come. Use Progress.'],
  },
  related: ['tabs', 'progress', 'field'],
});
