'use client';

import { DecisionDeck } from '@snitt-ui/react/decision-deck';
import { DescriptionDetails, DescriptionList, DescriptionTerm } from '@snitt-ui/react/description-list';

const items = [
  {
    id: 'refund',
    from: 'Support agent',
    title: 'Refund 1 295 kr to Maja Lindqvist',
    content: <p>The zip on her Tarn jacket broke after two weeks. She sent a photo, and the jacket is under warranty.</p>,
  },
  {
    id: 'order',
    from: 'Stock agent',
    title: 'Order 40 Fjell trousers',
    content: (
      <DescriptionList>
        <DescriptionTerm>In stock</DescriptionTerm>
        <DescriptionDetails>6</DescriptionDetails>
        <DescriptionTerm>Sold last week</DescriptionTerm>
        <DescriptionDetails>19</DescriptionDetails>
      </DescriptionList>
    ),
  },
  { id: 'reply', from: 'Support agent', title: 'Answer Noor Haddad', content: <p>“Hi Noor, the Skog boots run small. Take one size up, and send them back for free if they do not fit.”</p> },
  { id: 'price', from: 'Price agent', title: 'Lower the Tarn jacket to 1 095 kr', content: <p>Two other shops went down to 1 099 kr this morning.</p> },
];

export default function DecisionDeckBasic() {
  return <DecisionDeck aria-label="Waiting for you" className="max-w-sm" items={items} />;
}
