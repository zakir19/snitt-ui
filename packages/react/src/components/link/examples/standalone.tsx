import { Link } from '@snitt-ui/react/link';

export default function LinkStandalone() {
  return (
    <div className="grid justify-items-start gap-1">
      <Link variant="standalone" href="#customers">
        See all customers
      </Link>
      <Link variant="standalone" href="#invoices">
        Open unpaid invoices
      </Link>
    </div>
  );
}
