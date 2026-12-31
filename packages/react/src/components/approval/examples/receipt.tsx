import { Approval } from '@snitt-ui/react/approval';

export default function ApprovalReceipt() {
  return (
    <div className="grid w-full max-w-md gap-2">
      <Approval title="Refund 1 295 kr to Maja Lindqvist" defaultDecision={{ approved: true }} />
      <Approval title="Email all 340 customers" defaultDecision={{ approved: false, reason: 'Only those in Sweden' }} />
    </div>
  );
}
