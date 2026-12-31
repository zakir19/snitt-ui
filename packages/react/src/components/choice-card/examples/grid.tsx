import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';

const plans = [
  { id: 'stall', name: 'Market stall', text: 'One till and 100 products.', price: '0 kr' },
  { id: 'shop', name: 'Shop', text: 'Three staff and stock counts.', price: '249 kr a month' },
  { id: 'chain', name: 'Several shops', text: 'Transfers between warehouses.', price: '890 kr a month' },
];

export default function ChoiceCardGrid() {
  return (
    <ChoiceCardGroup aria-label="Plan" layout="grid" defaultValue="shop" className="max-w-2xl">
      {plans.map((plan) => (
        <ChoiceCard key={plan.id} value={plan.id}>
          <ChoiceCardTitle>{plan.name}</ChoiceCardTitle>
          {/* The price is part of the description, so it is read out with it. */}
          <ChoiceCardDescription>
            {plan.text}
            <span className="block pt-2 font-medium text-foreground tabular-nums">{plan.price}</span>
          </ChoiceCardDescription>
        </ChoiceCard>
      ))}
    </ChoiceCardGroup>
  );
}
