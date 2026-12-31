import { Button } from '@snitt-ui/react/button';
import { Field, FieldGroup, FieldLabel } from '@snitt-ui/react/field';
import { Input } from '@snitt-ui/react/input';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@snitt-ui/react/popover';

export default function PopoverBasic() {
  return (
    <Popover>
      <PopoverTrigger render={<Button variant="secondary">Parcel size</Button>} />
      <PopoverContent align="start">
        <PopoverHeader>
          <PopoverTitle>Parcel size</PopoverTitle>
          <PopoverDescription>Used to work out the shipping price.</PopoverDescription>
        </PopoverHeader>
        <FieldGroup>
          <Field>
            <FieldLabel>Length in cm</FieldLabel>
            <Input inputMode="numeric" defaultValue="40" autoComplete="off" />
          </Field>
          <Field>
            <FieldLabel>Weight in kg</FieldLabel>
            <Input inputMode="decimal" defaultValue="1.2" autoComplete="off" />
          </Field>
          <PopoverClose render={<Button>Save size</Button>} />
        </FieldGroup>
      </PopoverContent>
    </Popover>
  );
}
