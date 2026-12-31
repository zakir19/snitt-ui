import { Stat, StatDelta, StatLabel, StatValue } from '@snitt-ui/react/stat';

export default function StatSingle() {
  return (
    <Stat className="w-full max-w-xs">
      <StatLabel>Average delivery time</StatLabel>
      <StatValue>2 days</StatValue>
      <StatDelta value={-0.5} good="down" format={{ style: 'unit', unit: 'day', maximumFractionDigits: 1 }}>
        since June
      </StatDelta>
    </Stat>
  );
}
