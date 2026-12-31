import { Button } from '@snitt-ui/react/button';
import {
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@snitt-ui/react/dialog';

const TERMS = [
  ['Returns', 'Send anything back within 30 days, unworn and with the tag still on. We refund the card you paid with.'],
  ['Delivery', 'Orders placed before 14:00 on a weekday leave the same day. Remote addresses can take two days more.'],
  ['Repairs', 'We repair seams, zips and buckles for as long as you own the product. You only pay for shipping.'],
  ['Pre-orders', 'You are charged when the order ships, not when you place it. Cancel any time before that.'],
  ['Gift cards', 'Gift cards are valid for three years and can be used for part of an order.'],
  ['Personal data', 'We keep your order history for seven years because the tax office requires it, and nothing longer.'],
] as const;

export default function DialogScrolling() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="secondary">Read the terms</Button>} />
      <DialogContent size="sm">
        <DialogHeader>
          <DialogTitle>Terms of sale</DialogTitle>
        </DialogHeader>
        <DialogBody tabIndex={0} className="sn-focus-inset grid gap-4">
          {[...TERMS, ...TERMS].map(([title, text], index) => (
            <section key={index}>
              <h3 className="font-medium">{title}</h3>
              <p className="text-muted-foreground">{text}</p>
            </section>
          ))}
        </DialogBody>
        <DialogFooter>
          <DialogClose render={<Button>Accept terms</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
