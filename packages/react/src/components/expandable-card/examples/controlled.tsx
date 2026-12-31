import { Button } from '@snitt-ui/react/button';
import {
  ExpandableCard,
  ExpandableCardBody,
  ExpandableCardContent,
  ExpandableCardDescription,
  ExpandableCardHeader,
  ExpandableCardTitle,
  ExpandableCardTrigger,
} from '@snitt-ui/react/expandable-card';
import { useState } from 'react';

export default function ExpandableCardControlled() {
  const [open, setOpen] = useState(false);
  const [approved, setApproved] = useState(false);
  const state = approved ? 'Approved' : 'Needs approval';

  return (
    <ExpandableCard open={open} onOpenChange={setOpen}>
      <ExpandableCardTrigger className="w-full max-w-sm">
        <ExpandableCardHeader>
          <ExpandableCardTitle>Holiday, Jonas Ek</ExpandableCardTitle>
          <ExpandableCardDescription>{state}</ExpandableCardDescription>
        </ExpandableCardHeader>
      </ExpandableCardTrigger>
      <ExpandableCardContent className="max-w-md">
        <ExpandableCardHeader className="pe-14">
          <ExpandableCardTitle>Holiday, Jonas Ek</ExpandableCardTitle>
          <ExpandableCardDescription>{state}</ExpandableCardDescription>
        </ExpandableCardHeader>
        <ExpandableCardBody className="grid justify-items-start gap-4">
          <p>15 to 26 July. Aksel covers the shop counter and Maja takes the web orders.</p>
          <Button
            onClick={() => {
              setApproved(true);
              setOpen(false);
            }}
          >
            Approve holiday
          </Button>
        </ExpandableCardBody>
      </ExpandableCardContent>
    </ExpandableCard>
  );
}
