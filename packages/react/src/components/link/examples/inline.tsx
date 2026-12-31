import { Link } from '@snitt-ui/react/link';

export default function LinkInline() {
  return (
    <p className="max-w-prose text-sm leading-6">
      Noor Haddad asked to change the delivery address on <Link href="#order-1042">order 1042</Link>. Read the{' '}
      <Link href="#returns">returns and changes policy for orders that have already left the warehouse</Link> before
      you answer.
    </p>
  );
}
