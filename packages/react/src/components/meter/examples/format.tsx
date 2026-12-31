import { Meter, MeterLabel, MeterValue } from '@snitt-ui/react/meter';

export default function MeterFormat() {
  return (
    <Meter
      className="max-w-sm"
      value={41200}
      max={50000}
      format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
      thresholds={[{ from: 40000, tone: 'warning', text: 'Close to the limit' }]}
    >
      <MeterLabel>Advertising budget</MeterLabel>
      <MeterValue />
    </Meter>
  );
}
