'use client';

import { Button } from '@snitt-ui/react/button';
import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';
import { useState, type FormEvent } from 'react';

export default function ChoiceCardForm() {
  const [saved, setSaved] = useState('');
  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(String(new FormData(event.currentTarget).get('payout')));
  };
  return (
    <form onSubmit={save} className="grid max-w-sm justify-items-start gap-4">
      <div className="grid w-full gap-2">
        <h3 id="payout" className="text-sm font-medium">
          How often should we pay you?
        </h3>
        <ChoiceCardGroup name="payout" defaultValue="weekly" required aria-labelledby="payout">
          <ChoiceCard value="daily">
            <ChoiceCardTitle>Every day</ChoiceCardTitle>
            <ChoiceCardDescription>A fee of 0.5 percent.</ChoiceCardDescription>
          </ChoiceCard>
          <ChoiceCard value="weekly">
            <ChoiceCardTitle>Every Monday</ChoiceCardTitle>
            <ChoiceCardDescription>No fee.</ChoiceCardDescription>
          </ChoiceCard>
        </ChoiceCardGroup>
      </div>
      <Button type="submit">Save payouts</Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {saved ? `Saved. Payouts are now ${saved}.` : ''}
      </p>
    </form>
  );
}
