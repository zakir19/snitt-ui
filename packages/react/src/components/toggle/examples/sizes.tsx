import { BoldIcon, ItalicIcon, UnderlineIcon } from 'lucide-react';
import { Toggle } from '@snitt-ui/react/toggle';

export default function ToggleSizes() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Toggle size="sm" aria-label="Bold" defaultPressed>
        <BoldIcon aria-hidden="true" />
      </Toggle>
      <Toggle aria-label="Italic">
        <ItalicIcon aria-hidden="true" />
      </Toggle>
      <Toggle size="lg" aria-label="Underline">
        <UnderlineIcon aria-hidden="true" />
      </Toggle>
    </div>
  );
}
