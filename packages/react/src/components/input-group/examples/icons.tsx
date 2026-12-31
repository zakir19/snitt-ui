import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@snitt-ui/react/input-group';
import { CopyIcon, MailIcon, PackageIcon } from 'lucide-react';

export default function InputGroupIcons() {
  return (
    <div className="grid max-w-xs gap-3">
      <InputGroup>
        <InputGroupAddon>
          <MailIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput type="email" aria-label="Customer email" placeholder="name@nordlund.example" />
      </InputGroup>
      <InputGroup>
        <InputGroupAddon>
          <PackageIcon aria-hidden="true" />
        </InputGroupAddon>
        <InputGroupInput readOnly aria-label="Tracking number" defaultValue="NL-7720-4418-SE" />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label="Copy tracking number"
            onClick={() => void navigator.clipboard?.writeText('NL-7720-4418-SE')}
          >
            <CopyIcon aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </div>
  );
}
