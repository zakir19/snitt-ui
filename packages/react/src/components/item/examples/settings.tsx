import { Button } from '@snitt-ui/react/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@snitt-ui/react/item';
import { BellIcon, CreditCardIcon, TruckIcon } from 'lucide-react';

const settings = [
  { icon: BellIcon, title: 'Order emails', text: 'Sent to orders@nordlund.example', action: 'Change' },
  { icon: TruckIcon, title: 'Pickup times', text: 'Weekdays at 15:00', action: 'Change' },
  { icon: CreditCardIcon, title: 'Payment card', text: 'Ends in 4421', action: 'Replace' },
];

export default function ItemSettings() {
  return (
    <ItemGroup className="max-w-md" aria-label="Shop settings">
      {settings.map(({ icon: Icon, title, text, action }) => (
        <Item key={title}>
          <ItemMedia variant="icon">
            <Icon aria-hidden="true" />
          </ItemMedia>
          <ItemContent>
            <ItemTitle>{title}</ItemTitle>
            <ItemDescription>{text}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <Button variant="secondary" size="sm" aria-label={`${action} ${title.toLowerCase()}`}>
              {action}
            </Button>
          </ItemActions>
        </Item>
      ))}
    </ItemGroup>
  );
}
