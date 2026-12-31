import type { PieceMeta } from '../kit/meta.ts';
import { OverdraftSink } from './overdraft-sink.tsx';

export const meta: PieceMeta = {
  title: 'Overdraft sink',
  summary: 'A balance floats on a waterline. Spend more than there is and it sinks through zero, takes a minus sign and lies half under until money comes in.',
  play: 'click',
  mood: 'quiet',
  tags: ['balance', 'money', 'negative', 'account', 'counter'],
  film: ['click:Order fabric', 'wait:1500', 'click:Invoice paid'],
  height: 320,
};

const moves = [
  { label: 'Order fabric', amount: -1890 },
  { label: 'Invoice paid', amount: 2400 },
];

export default function Demo() {
  return <OverdraftSink moves={moves} />;
}
