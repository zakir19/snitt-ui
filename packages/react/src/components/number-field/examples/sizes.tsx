import { NumberField } from '@snitt-ui/react/number-field';

export default function NumberFieldSizes() {
  return (
    <div className="grid justify-items-start gap-3">
      <NumberField size="sm" defaultValue={1} min={0} aria-label="Wool socks" />
      <NumberField defaultValue={2} min={0} aria-label="Trail caps" />
      <NumberField size="lg" defaultValue={3} min={0} aria-label="Rain covers" />
    </div>
  );
}
