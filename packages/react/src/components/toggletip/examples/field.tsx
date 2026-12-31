import { Field, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import { Toggletip, ToggletipContent, ToggletipTrigger } from '@snitt-ui/react/toggletip';

export default function ToggletipField() {
  return (
    <Field className="max-w-xs pt-20">
      <div className="flex items-center gap-1">
        <FieldLabel>Organisation number</FieldLabel>
        <Toggletip>
          <ToggletipTrigger aria-label="Where to find the organisation number" />
          <ToggletipContent>Ten digits, printed at the top of the company’s registration certificate.</ToggletipContent>
        </Toggletip>
      </div>
      <Input inputMode="numeric" placeholder="556677-8899" autoComplete="off" />
    </Field>
  );
}
