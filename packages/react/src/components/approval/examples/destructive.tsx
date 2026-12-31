import { Approval, ApprovalActions, ApprovalDetails } from '@snitt-ui/react/approval';

export default function ApprovalDestructive() {
  return (
    <Approval className="w-full max-w-md" destructive title="Delete 14 draft orders">
      <ApprovalDetails values={{ Orders: 'NC-1201 to NC-1214', Created: 'Before 1 November 2026' }}>
        <p className="mt-2 text-muted-foreground">Deleted orders cannot be brought back.</p>
      </ApprovalDetails>
      <ApprovalActions />
    </Approval>
  );
}
