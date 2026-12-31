'use client';

import { ModelPicker, type Model } from '@snitt-ui/react/model-picker';
import { useState } from 'react';

const efforts = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

const models: Model[] = [
  { id: 'nord-large', name: 'Nord Large', provider: 'Nordlund', description: 'Thinks before it answers' },
  { id: 'nord-small', name: 'Nord Small', provider: 'Nordlund', description: 'Answers at once', efforts: [] },
];

export default function ModelPickerEffort() {
  const [model, setModel] = useState('nord-large');
  const [effort, setEffort] = useState('medium');
  return (
    <div className="grid justify-items-start gap-3">
      <ModelPicker
        models={models}
        value={model}
        onValueChange={setModel}
        efforts={efforts}
        effort={effort}
        onEffortChange={setEffort}
        maxRecent={0}
      />
      <p className="m-0 text-sm text-muted-foreground">
        Sends {model}
        {model === 'nord-large' ? ` with ${effort} effort` : ''}.
      </p>
    </div>
  );
}
