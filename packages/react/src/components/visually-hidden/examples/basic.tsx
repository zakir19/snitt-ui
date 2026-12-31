import { PackageIcon } from 'lucide-react';
import { VisuallyHidden } from '@snitt-ui/react/visually-hidden';

export default function VisuallyHiddenBasic() {
  return (
    <p className="flex items-center gap-2 text-sm">
      <PackageIcon aria-hidden="true" className="size-4" />
      <span className="tabular-nums">12</span>
      <VisuallyHidden>parcels waiting to be packed</VisuallyHidden>
    </p>
  );
}
