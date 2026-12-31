import { Reasoning, ReasoningContent, ReasoningTrigger } from '@snitt-ui/react/reasoning';

export default function ReasoningOpen() {
  return (
    <Reasoning className="w-full max-w-md" duration={3} defaultOpen>
      <ReasoningTrigger />
      <ReasoningContent>
        {'Two orders match the name Noor Haddad.\n\nThe newer one is still in the warehouse, so that is the one the address change is about.'}
      </ReasoningContent>
    </Reasoning>
  );
}
