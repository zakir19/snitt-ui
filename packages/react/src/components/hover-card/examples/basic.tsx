import { HoverCard, HoverCardContent, HoverCardTrigger } from '@snitt-ui/react/hover-card';

export default function HoverCardBasic() {
  return (
    <p className="text-center text-sm">
      Order 5821 was packed by{' '}
      <HoverCard>
        <HoverCardTrigger href="#maja">Maja Lindqvist</HoverCardTrigger>
        <HoverCardContent>
          <p className="font-semibold">Maja Lindqvist</p>
          <p className="text-muted-foreground">Store manager in Umeå since 2021.</p>
          <p className="mt-3">Handles returns and refunds. Works Monday to Thursday.</p>
        </HoverCardContent>
      </HoverCard>
      .
    </p>
  );
}
