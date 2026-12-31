import { Reasoning, ReasoningContent, ReasoningTrigger } from '@snitt-ui/react/reasoning';

export default function ReasoningFinished() {
  return (
    <Reasoning className="w-full max-w-md" duration={8}>
      <ReasoningTrigger />
      <ReasoningContent>
        Invoice INV-2291 is nine days past due. A friendly reminder is enough; the customer has always paid before.
      </ReasoningContent>
    </Reasoning>
  );
}
