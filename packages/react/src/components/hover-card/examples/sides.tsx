import { LinkButton } from '@snitt-ui/react/button';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@snitt-ui/react/hover-card';

export default function HoverCardSides() {
  return (
    <div className="flex justify-center pt-32">
      <HoverCard>
        <HoverCardTrigger render={<LinkButton variant="link" href="#invoice">Invoice 1042</LinkButton>} />
        <HoverCardContent side="top" className="w-60">
          <p className="font-semibold">2 733 kr, not paid</p>
          <p className="text-muted-foreground">Due on 30 June. Sent to Jonas Ek.</p>
        </HoverCardContent>
      </HoverCard>
    </div>
  );
}
