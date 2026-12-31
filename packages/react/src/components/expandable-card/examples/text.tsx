import {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardHeader,
  ExpandableCardTitle,
  ExpandableCardTrigger,
} from '@snitt-ui/react/expandable-card';

export default function ExpandableCardText() {
  return (
    <ExpandableCard>
      <ExpandableCardTrigger className="w-full max-w-sm">
        <ExpandableCardHeader>
          <ExpandableCardTitle>Return from Aksel Berg</ExpandableCardTitle>
          <ExpandableCardDescription>Wool socks, the wrong size. Waiting for the parcel.</ExpandableCardDescription>
        </ExpandableCardHeader>
      </ExpandableCardTrigger>
      <ExpandableCardContent className="max-w-md">
        <ExpandableCardHeader className="pe-14">
          <ExpandableCardTitle>Return from Aksel Berg</ExpandableCardTitle>
          <ExpandableCardDescription>Wool socks, the wrong size. Waiting for the parcel.</ExpandableCardDescription>
        </ExpandableCardHeader>
        <ExpandableCardBody>
          <p>
            He ordered size 39 to 42 and needs 43 to 46. Send the new pair when the parcel is scanned at the warehouse.
            Noor has put one aside.
          </p>
        </ExpandableCardBody>
      </ExpandableCardContent>
    </ExpandableCard>
  );
}
