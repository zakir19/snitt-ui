import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';

export default function ChoiceCardMultiple() {
  return (
    <ChoiceCardGroup multiple aria-label="Extras" name="extras" defaultValue={['wrap']} className="max-w-sm">
      <ChoiceCard value="wrap">
        <ChoiceCardTitle>Gift wrapping</ChoiceCardTitle>
        <ChoiceCardDescription>Recycled paper and a card. 39 kr.</ChoiceCardDescription>
      </ChoiceCard>
      <ChoiceCard value="proofing">
        <ChoiceCardTitle>Waterproofing</ChoiceCardTitle>
        <ChoiceCardDescription>We treat the jacket before it ships. 120 kr.</ChoiceCardDescription>
      </ChoiceCard>
      <ChoiceCard value="insurance">
        <ChoiceCardTitle>Delivery insurance</ChoiceCardTitle>
        <ChoiceCardDescription>Covers loss and damage on the way. 25 kr.</ChoiceCardDescription>
      </ChoiceCard>
      <ChoiceCard value="express" disabled>
        <ChoiceCardTitle>Same day</ChoiceCardTitle>
        <ChoiceCardDescription>Not available outside Stockholm.</ChoiceCardDescription>
      </ChoiceCard>
    </ChoiceCardGroup>
  );
}
