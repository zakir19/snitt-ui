import { ChoiceCard, ChoiceCardDescription, ChoiceCardGroup, ChoiceCardTitle } from '@snitt-ui/react/choice-card';

export default function ChoiceCardBasic() {
  return (
    <ChoiceCardGroup aria-label="Delivery" name="delivery" defaultValue="home" className="max-w-sm">
      <ChoiceCard value="home">
        <ChoiceCardTitle>Home delivery</ChoiceCardTitle>
        <ChoiceCardDescription>Friday between 8 and 12. 79 kr.</ChoiceCardDescription>
      </ChoiceCard>
      <ChoiceCard value="locker">
        <ChoiceCardTitle>Parcel locker</ChoiceCardTitle>
        <ChoiceCardDescription>Thursday, at the locker by the station. 49 kr.</ChoiceCardDescription>
      </ChoiceCard>
      <ChoiceCard value="store">
        <ChoiceCardTitle>Collect in the shop</ChoiceCardTitle>
        <ChoiceCardDescription>Ready tomorrow. Free.</ChoiceCardDescription>
      </ChoiceCard>
    </ChoiceCardGroup>
  );
}
