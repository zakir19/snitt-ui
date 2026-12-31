import { Button } from '@snitt-ui/react/button';
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
} from '@snitt-ui/react/popover';

export default function PopoverAnchored() {
  return (
    <Popover>
      <PopoverAnchor className="flex w-full max-w-sm items-center justify-between gap-3 rounded-xl bg-card p-3 text-sm">
        <span>Invoice 1042, 2 733 kr</span>
        <PopoverTrigger render={<Button variant="ghost" size="sm">Why this total?</Button>} />
      </PopoverAnchor>
      <PopoverContent align="start">
        <PopoverTitle>2 733 kr in total</PopoverTitle>
        <PopoverDescription>Goods 2 186 kr and 547 kr VAT. Shipping is free over 1 000 kr.</PopoverDescription>
      </PopoverContent>
    </Popover>
  );
}
