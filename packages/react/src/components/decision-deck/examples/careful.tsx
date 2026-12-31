'use client';

import { DecisionDeck, type Verdict } from '@snitt-ui/react/decision-deck';
import { useState } from 'react';

const items = [
  { id: 'delete', title: 'Delete 318 old customers', content: <p>They have not ordered since 2019. Their orders stay, without a name.</p>, careful: true },
  { id: 'export', title: 'Export the customer list first', content: <p>A file with names and addresses, kept for 30 days.</p> },
];

export default function DecisionDeckCareful() {
  const [decisions, setDecisions] = useState<Readonly<Record<string, Verdict>>>({});
  return <DecisionDeck aria-label="Cleaning up customers" className="max-w-sm" items={items} decisions={decisions} onDecisionsChange={setDecisions} />;
}
