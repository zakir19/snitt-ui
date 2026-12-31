'use client';

import { Approval, ApprovalActions, ApprovalDetails, type ApprovalDecision } from '@snitt-ui/react/approval';
import { Button } from '@snitt-ui/react/button';
import { useState } from 'react';

export default function ApprovalBasic() {
  const [decision, setDecision] = useState<ApprovalDecision | null>(null);
  return (
    <div className="grid w-full max-w-md justify-items-start gap-4">
      <Approval className="w-full" title="Send a payment reminder" decision={decision} onDecision={setDecision}>
        <ApprovalDetails values={{ To: 'aksel@nordlund.example', Subject: 'Invoice INV-2291 is due', Amount: '2 480 kr' }} />
        <ApprovalActions allowAlways approveLabel="Send email" />
      </Approval>
      {decision ? (
        <Button variant="outline" size="sm" onClick={() => setDecision(null)}>
          Ask again
        </Button>
      ) : null}
    </div>
  );
}
