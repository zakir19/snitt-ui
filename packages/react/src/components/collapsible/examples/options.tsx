import { Button } from '@snitt-ui/react/button';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@snitt-ui/react/collapsible';
import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { PlusIcon } from 'lucide-react';

export default function CollapsibleOptions() {
  return (
    <form className="grid w-full max-w-xs gap-3" onSubmit={(event) => event.preventDefault()}>
      <Field>
        <FieldLabel>Delivery address</FieldLabel>
        <Input defaultValue="Storgatan 12, Östersund" />
      </Field>
      <Collapsible>
        <CollapsibleTrigger
          render={
            <Button type="button" variant="ghost" size="sm" className="group -ms-3">
              <PlusIcon
                aria-hidden="true"
                className="[transition:rotate_var(--spring-pop)] group-data-panel-open:rotate-45 motion-reduce:transition-none"
              />
              Delivery options
            </Button>
          }
        />
        <CollapsibleContent className="grid gap-3 py-2">
          <Field>
            <FieldLabel>Door code</FieldLabel>
            <Input inputMode="numeric" />
          </Field>
          <Field>
            <FieldLabel>Note to the driver</FieldLabel>
            <Input />
          </Field>
        </CollapsibleContent>
      </Collapsible>
      <Button type="submit" className="justify-self-start">
        Save address
      </Button>
    </form>
  );
}
