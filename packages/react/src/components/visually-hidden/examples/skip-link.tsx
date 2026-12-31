import { SkipLink } from '@snitt-ui/react/visually-hidden';

export default function SkipLinkExample() {
  return (
    <div className="grid gap-3 text-sm">
      <SkipLink href="#order-list">Skip to orders</SkipLink>
      <p className="text-muted-foreground">Nordlund &amp; Co navigation sits here.</p>
      <div id="order-list" className="sn-focus rounded-xl bg-card p-4 text-card-foreground">
        Orders for today
      </div>
    </div>
  );
}
