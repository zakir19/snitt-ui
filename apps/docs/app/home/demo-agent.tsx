import { useEffect, useState } from 'react';
import { Approval, ApprovalActions, ApprovalDetails, type ApprovalDecision } from '@snitt-ui/react/approval';
import { Button } from '@snitt-ui/react/button';
import { Message, MessageContent } from '@snitt-ui/react/message';
import { ToolCallGroup, type ToolPart } from '@snitt-ui/react/tool-call';

const STEPS = [
  { name: 'findOrder', title: 'Find order', input: { order: 'NL-1042' }, output: { customer: 'Maja Lindqvist' }, duration: 640 },
  { name: 'checkStock', title: 'Check stock', input: { product: 'Shell jacket' }, output: { inStock: 4 }, duration: 1200 },
  { name: 'draftEmail', title: 'Draft email', input: { to: 'maja@nordlund.example' }, output: 'Your new jacket ships on Monday.', duration: 1500 },
];

export function AgentDemo() {
  const [done, setDone] = useState(STEPS.length);
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  const isWorking = done < STEPS.length;
  useEffect(() => {
    if (!isWorking) return;
    const timer = setTimeout(() => setDone(done + 1), STEPS[done]?.duration);
    return () => clearTimeout(timer);
  }, [done, isWorking]);
  const parts = STEPS.slice(0, done + 1).map(
    ({ name, title, input, output, duration }, index): ToolPart => ({
      type: `tool-${name}`,
      toolCallId: name,
      title,
      input,
      state: index < done ? 'output-available' : 'input-available',
      output: index < done ? output : undefined,
      duration: index < done ? duration : undefined,
    }),
  );
  return (
    <div className="grid min-h-80 content-start lg:min-h-88 gap-4">
      <Message from="user">
        <MessageContent>Maja wants the black shell jacket. Do we have it?</MessageContent>
      </Message>
      <ToolCallGroup parts={parts} />
      {isWorking ? null : (
        <>
          <Message from="assistant">
            <MessageContent>Four in stock. I wrote her a reply.</MessageContent>
          </Message>
          <Approval title="Send the reply to Maja" decision={decision} onDecision={setDecision}>
            <ApprovalDetails values={{ To: 'maja@nordlund.example', Subject: 'Your new jacket' }} />
            <ApprovalActions approveLabel="Send email" askReason={false} />
          </Approval>
        </>
      )}
      {decision ? (
        <Button
          size="sm"
          variant="ghost"
          className="justify-self-start"
          onClick={() => {
            setDecision(null);
            setDone(0);
          }}
        >
          Ask again
        </Button>
      ) : null}
    </div>
  );
}
