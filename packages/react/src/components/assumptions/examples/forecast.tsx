'use client';

import { Assumptions, AssumptionsList, AssumptionsUpdate, AssumptionText, type AssumptionValues } from '@snitt-ui/react/assumptions';
import { useState } from 'react';

const items = [
  { id: 'winter', label: 'Winter', options: [{ value: 'normal', label: 'A normal winter' }, { value: 'mild', label: 'A mild winter' }] },
  { id: 'price', label: 'Prices', options: [{ value: 'same', label: 'Same prices' }, { value: 'higher', label: 'Prices up 5%' }] },
];
const start = { winter: 'normal', price: 'same' };
const sold: Record<string, number> = { 'normal same': 1900, 'mild same': 1240, 'normal higher': 1780, 'mild higher': 1130 };

export default function AssumptionsForecast() {
  const [answer, setAnswer] = useState<AssumptionValues>(start);
  return (
    <Assumptions className="max-w-md" items={items} defaultValue={start} onUpdate={setAnswer}>
      <AssumptionsList />
      <p>
        We will sell about <AssumptionText uses={['winter', 'price']}>{sold[`${answer.winter} ${answer.price}`]} down jackets</AssumptionText> before March.{' '}
        <AssumptionText uses="winter">{answer.winter === 'mild' ? 'Order less from January on' : 'Order more at the start of January'}</AssumptionText>, because the supplier needs three weeks.
      </p>
      <AssumptionsUpdate />
    </Assumptions>
  );
}
