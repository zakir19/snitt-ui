'use client';

import { QuestionFlow, type QuestionAnswers } from '@snitt-ui/react/question-flow';
import { useState } from 'react';

export default function QuestionFlowResume() {
  // In an app, save these with the conversation and pass them back in.
  const [answers, setAnswers] = useState<QuestionAnswers>({ reason: 'size' });
  return (
    <QuestionFlow
      className="max-w-md"
      answers={answers}
      onAnswersChange={setAnswers}
      questions={[
        {
          id: 'reason',
          question: 'Why is the jacket coming back?',
          options: [
            { value: 'size', label: 'Wrong size' },
            { value: 'colour', label: 'Not the colour I expected' },
            { value: 'fault', label: 'Something is broken' },
          ],
        },
        {
          id: 'instead',
          question: 'What would you like instead?',
          options: [
            { value: 'exchange', label: 'Another size' },
            { value: 'refund', label: 'Money back' },
          ],
          optional: true,
        },
      ]}
    />
  );
}
