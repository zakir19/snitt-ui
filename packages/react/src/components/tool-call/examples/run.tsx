'use client';

import { Button } from '@snitt-ui/react/button';
import { ToolCallGroup, type ToolPart, type ToolState } from '@snitt-ui/react/tool-call';
import { useEffect, useState } from 'react';

const steps = [
  { name: 'findOrder', title: 'Find order', input: { order: 'NC-1042' }, output: { customer: 'Maja Lindqvist', total: '1 295 kr' }, duration: 640 },
  { name: 'checkStock', title: 'Check stock', input: { product: 'Fjäll shell jacket' }, output: { inStock: 4 }, duration: 1200 },
  { name: 'draftEmail', title: 'Draft email', input: { to: 'maja@nordlund.example' }, output: 'Hi Maja, your new jacket ships on Monday.', duration: 2300 },
];

const partsAt = (tick: number): ToolPart[] =>
  steps.slice(0, Math.min(tick + 1, steps.length)).map((step, index) => {
    const state: ToolState = index < tick ? 'output-available' : 'input-available';
    return {
      type: `tool-${step.name}`,
      toolCallId: step.name,
      title: step.title,
      state,
      input: step.input,
      output: index < tick ? step.output : undefined,
      duration: index < tick ? step.duration : undefined,
    };
  });

export default function ToolCallRun() {
  const [tick, setTick] = useState(steps.length);

  useEffect(() => {
    if (tick >= steps.length) return;
    const timer = setTimeout(() => setTick(tick + 1), 1400);
    return () => clearTimeout(timer);
  }, [tick]);

  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <ToolCallGroup className="w-full" parts={partsAt(tick)} />
      <Button variant="outline" size="sm" onClick={() => setTick(0)}>
        Run again
      </Button>
    </div>
  );
}
