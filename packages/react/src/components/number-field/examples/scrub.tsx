import {
  NumberField,
  NumberFieldDecrement,
  NumberFieldGroup,
  NumberFieldIncrement,
  NumberFieldInput,
  NumberFieldScrubArea,
} from '@snitt-ui/react/number-field';
import { useId } from 'react';

export default function NumberFieldScrub() {
  const id = useId();
  return (
    <NumberField id={id} defaultValue={120} min={0} max={500}>
      <NumberFieldScrubArea>
        <label htmlFor={id}>Stock in Malmö</label>
      </NumberFieldScrubArea>
      <NumberFieldGroup>
        <NumberFieldDecrement />
        <NumberFieldInput />
        <NumberFieldIncrement />
      </NumberFieldGroup>
    </NumberField>
  );
}
