import { Stat, StatDelta, StatGroup, StatLabel, StatValue } from '@snitt-ui/react/stat';

export default function StatGroupExample() {
  return (
    <StatGroup>
      <Stat>
        <StatLabel>Sales today</StatLabel>
        <StatValue value={48200} format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }} />
        <StatDelta value={0.12}>since yesterday</StatDelta>
      </Stat>
      <Stat>
        <StatLabel>Returns</StatLabel>
        <StatValue value={7} />
        <StatDelta value={-0.3} good="down">
          this week
        </StatDelta>
      </Stat>
      <Stat>
        <StatLabel>Orders to pack</StatLabel>
        <StatValue value={12} />
        <StatDelta value={0}>since this morning</StatDelta>
      </Stat>
    </StatGroup>
  );
}
