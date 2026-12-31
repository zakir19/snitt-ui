import { CopyButton } from '@snitt-ui/react/copy-button';

export default function CopyButtonIcon() {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span>maja.lindqvist@nordlund.example</span>
      <CopyButton
        value="maja.lindqvist@nordlund.example"
        size="icon-sm"
        variant="ghost"
        aria-label="Copy email address"
      />
    </div>
  );
}
