import type { ComponentProps } from 'react';
import { Link } from '@snitt-ui/react/link';

/** Stands in for the link of your router. */
function RouterLink({ to, ...props }: ComponentProps<'a'> & { to: string }) {
  return <a href={`#${to}`} {...props} />;
}

export default function LinkRouter() {
  return (
    <Link variant="standalone" render={<RouterLink to="/products" />}>
      Back to products
    </Link>
  );
}
