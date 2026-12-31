'use client';

import { Assumptions, AssumptionsList, AssumptionsUpdate, AssumptionText, type AssumptionValues } from '@snitt-ui/react/assumptions';
import { NumberTicker } from '@snitt-ui/react/number-ticker';
import { useState } from 'react';

const items = [
  { id: 'count', label: 'Number of jackets', options: [{ value: '20', label: '20 jackets' }, { value: '50', label: '50 jackets' }] },
  { id: 'vat', label: 'VAT', options: [{ value: 'without', label: 'Without VAT' }, { value: 'with', label: 'VAT included' }] },
  { id: 'place', label: 'Delivery', options: [{ value: 'umea', label: 'To Umeå' }, { value: 'oslo', label: 'To Oslo' }] },
];
const start = { count: '20', vat: 'without', place: 'umea' };
const kronor = { style: 'currency', currency: 'SEK', maximumFractionDigits: 0 } as const;

export default function AssumptionsOffer() {
  const [answer, setAnswer] = useState<AssumptionValues>(start);
  const count = Number(answer.count);
  const total = count * (count > 20 ? 960 : 1036) * (answer.vat === 'with' ? 1.25 : 1);

  // Ask your model here, and only for the parts that changed.
  const write = async (values: AssumptionValues): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    setAnswer(values);
  };

  return (
    <Assumptions className="max-w-md" items={items} defaultValue={start} onUpdate={write}>
      <AssumptionsList />
      <p className="text-base leading-7">
        The Tarn jacket is in stock in all sizes. Together they cost{' '}
        <AssumptionText uses={['count', 'vat']}>
          <NumberTicker value={total} format={kronor} /> {answer.vat === 'with' ? 'with VAT' : 'before VAT'}
        </AssumptionText>
        , and they arrive <AssumptionText uses="place">{answer.place === 'oslo' ? 'in Oslo on Monday, after customs' : 'in Umeå on Thursday'}</AssumptionText>. You can send back what does not fit
        within 30 days.
      </p>
      <AssumptionsUpdate />
    </Assumptions>
  );
}
