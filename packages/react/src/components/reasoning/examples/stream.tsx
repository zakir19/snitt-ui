'use client';

import { Button } from '@snitt-ui/react/button';
import { Reasoning, ReasoningContent, ReasoningTrigger } from '@snitt-ui/react/reasoning';
import { useEffect, useState } from 'react';

const words = (
  'The customer bought the shell jacket in size M nine days ago, so the 30 day return window is still open. ' +
  'The note says the sleeves are too short. Size L is in stock in Gothenburg. ' +
  'An exchange is better than a refund here: offer L, send a return label, and keep the discount from the first order.'
).split(' ');

export default function ReasoningStream() {
  const [count, setCount] = useState(words.length);
  const streaming = count < words.length;

  useEffect(() => {
    if (!streaming) return;
    const timer = setTimeout(() => setCount(count + 1), 70);
    return () => clearTimeout(timer);
  }, [count, streaming]);

  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <Reasoning className="w-full" streaming={streaming}>
        <ReasoningTrigger />
        <ReasoningContent>{words.slice(0, count).join(' ')}</ReasoningContent>
      </Reasoning>
      <Button variant="outline" size="sm" onClick={() => setCount(0)}>
        Think again
      </Button>
    </div>
  );
}
