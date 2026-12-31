import { Gauge } from '@snitt-ui/react/gauge';

export default function GaugeEmpty() {
  return <Gauge label="Cold room humidity" value={null} />;
}
