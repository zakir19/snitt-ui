import { Meter, MeterLabel, MeterValue } from '@snitt-ui/react/meter';

export default function MeterSegments() {
  return (
    <Meter
      className="max-w-sm"
      segments={[
        { id: 'jackets', label: 'Jackets', value: 38 },
        { id: 'boots', label: 'Boots', value: 22 },
        { id: 'packs', label: 'Backpacks', value: 14 },
      ]}
    >
      <MeterLabel>Warehouse space</MeterLabel>
      <MeterValue />
    </Meter>
  );
}
