import { Item, ItemContent, ItemDescription, ItemTitle } from '@snitt-ui/react/item';

export default function ItemSingle() {
  return (
    <Item className="max-w-md" render={<button type="button" onClick={() => window.print()} />}>
      <ItemContent>
        <ItemTitle>Print today’s packing list</ItemTitle>
        <ItemDescription>12 orders, sorted by shelf</ItemDescription>
      </ItemContent>
    </Item>
  );
}
