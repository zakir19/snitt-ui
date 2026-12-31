import { Badge } from '@snitt-ui/react/badge';
import { ArrowUpRightIcon } from 'lucide-react';

export default function BadgeLink() {
  return (
    <p className="flex flex-wrap items-center gap-2 text-sm">
      Invoice 2041
      <Badge tone="warning" render={<a href="#payments" />}>
        Due in 3 days
        <ArrowUpRightIcon className="rtl:-scale-x-100" />
      </Badge>
    </p>
  );
}
