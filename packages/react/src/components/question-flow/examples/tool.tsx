'use client';

import { Button } from '@snitt-ui/react/button';
import { QuestionFlow, type Question, type QuestionAnswers } from '@snitt-ui/react/question-flow';
import { useState } from 'react';

const asked: Question[] = [
  { id: 'date', question: 'When should the sale start?', options: ['Monday 4 January', 'Friday 8 January'], allowOther: true },
  { id: 'discount', question: 'How large should the discount be?', options: ['20 %', '30 %', '40 %'] },
];

export default function QuestionFlowTool() {
  // Shaped like a tool part from an AI SDK message.
  const [part, setPart] = useState<{
    state: 'input-streaming' | 'input-available' | 'output-available';
    input?: { questions?: Question[] };
    output?: QuestionAnswers;
  }>({ state: 'input-streaming', input: { questions: asked.slice(0, 1) } });

  return (
    <div className="grid w-full max-w-md justify-items-start gap-3">
      <QuestionFlow
        className="w-full"
        questions={part.input?.questions}
        streaming={part.state === 'input-streaming'}
        done={part.state === 'output-available'}
        answers={part.output}
        onComplete={(output) => setPart((current) => ({ ...current, state: 'output-available', output }))}
      />
      {part.state === 'input-streaming' ? (
        <Button variant="outline" size="sm" onClick={() => setPart({ state: 'input-available', input: { questions: asked } })}>
          Finish the tool call
        </Button>
      ) : null}
    </div>
  );
}
