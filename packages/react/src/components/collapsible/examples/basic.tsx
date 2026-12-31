import { Button } from '@snitt-ui/react/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@snitt-ui/react/collapsible';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';

const rows = ['Shell jacket, size M', 'Wool base layer, size M'];
const more = ['Winter boots, size 42', 'Wool socks, two pairs', 'Head lamp'];

const row = 'rounded-lg bg-block px-3 py-2 text-sm text-secondary-foreground';

export default function CollapsibleBasic() {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="w-full max-w-xs">
      <p className="mb-2 text-sm font-medium">Order 4812</p>
      <ul className="grid gap-0.5">
        {rows.map((name) => (
          <li key={name} className={row}>
            {name}
          </li>
        ))}
      </ul>
      <CollapsibleContent>
        <ul className="grid gap-0.5 pt-0.5">
          {more.map((name) => (
            <li key={name} className={row}>
              {name}
            </li>
          ))}
        </ul>
      </CollapsibleContent>
      <CollapsibleTrigger
        render={
          <Button variant="ghost" size="sm" className="group mt-2">
            <TextMorph>{open ? 'Show fewer' : 'Show all 5 items'}</TextMorph>
            <ChevronDownIcon
              aria-hidden="true"
              className="[transition:rotate_var(--spring-pop)] group-data-panel-open:rotate-180 motion-reduce:transition-none"
            />
          </Button>
        }
      />
    </Collapsible>
  );
}
