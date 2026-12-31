import { Gauge } from '@snitt/react/gauge';

export default function GaugeEmpty() {
  return <Gauge label="Cold room humidity" value={null} />;
}
