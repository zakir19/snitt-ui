import { Gauge } from '@snitt-ui/react/gauge';

export default function GaugeBasic() {
  return (
    <Gauge
      label="Orders packed on time"
      value={0.86}
      max={1}
      format={{ style: 'percent' }}
      thresholds={[
        { from: 0, label: 'Behind', tone: 'destructive' },
        { from: 0.6, label: 'At risk', tone: 'warning' },
        { from: 0.8, label: 'On track', tone: 'success' },
      ]}
    />
  );
}
