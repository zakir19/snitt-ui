import { Button } from '@snitt-ui/react/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@snitt-ui/react/collapsible';
import { TextMorph } from '@snitt-ui/react/text-morph';
import { useState } from 'react';

export default function CollapsibleShowMore() {
  const [open, setOpen] = useState(false);
  return (
    <Collapsible open={open} onOpenChange={setOpen} className="w-full max-w-sm text-sm">
      {/* The fade is a mask three times too tall when open, so it slides away instead of blinking off. */}
      <p
        className={
          open
            ? '[mask-image:linear-gradient(black_40%,transparent)] [mask-size:100%_300%] [transition:mask-size_300ms_var(--ease-snap)]'
            : '[mask-image:linear-gradient(black_40%,transparent)] [mask-size:100%_100%] [transition:mask-size_200ms_var(--ease-snap)]'
        }
      >
        The Fjäll shell was made for long days above the tree line. The face fabric is woven from recycled nylon and
        the seams are taped by hand in small batches.
      </p>
      <CollapsibleContent>
        <p className="pt-2">
          The hood fits over a helmet, both chest pockets stay clear of a hip belt, and every zip can be opened with
          gloves on. When it wears through we patch it in our shop in Östersund.
        </p>
      </CollapsibleContent>
      <CollapsibleTrigger
        render={
          <Button variant="link" className="h-auto px-0 py-1">
            <TextMorph>{open ? 'Show less' : 'Show more'}</TextMorph>
          </Button>
        }
      />
    </Collapsible>
  );
}
