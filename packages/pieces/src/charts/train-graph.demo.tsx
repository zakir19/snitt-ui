import type { PieceMeta } from '../kit/meta.ts';
import { createRandom } from '../kit/random.ts';
import { TrainGraph, type Run } from './train-graph.tsx';

export const meta: PieceMeta = {
  title: 'Train graph',
  summary: 'Each order is a line through the packing stations, and dragging the now line runs wagons along them so queues and overtakes show.',
  play: 'drag',
  mood: 'loud',
  tags: ['chart', 'timetable', 'queue', 'flow', 'railway'],
  height: 430,
};

// One packing bench with express parcels first: the morning rush builds a queue.
function day(): Run[] {
  const chance = createRandom(12);
  const orders = Array.from({ length: 26 }, (_, index) => {
    const placed = Math.round(485 + index * 9 + (index > 8 && index < 20 ? -(index - 8) * 4 : 0) + chance() * 8);
    return { name: `Order ${2100 + index}`, express: index % 6 === 4, placed, picked: Math.round(placed + 24 + chance() * 14) };
  });
  const bench: { order: number; start: number }[] = [];
  const waiting = orders.map((_, index) => index);
  let free = 0;
  while (waiting.length) {
    const next = Math.min(...waiting.map((index) => orders[index]?.picked ?? 0));
    const start = Math.max(free, next);
    const ready = waiting.filter((index) => (orders[index]?.picked ?? 0) <= start).sort((a, b) => Number(orders[b]?.express) - Number(orders[a]?.express) || (orders[a]?.picked ?? 0) - (orders[b]?.picked ?? 0));
    const order = ready[0] ?? 0;
    bench.push({ order, start });
    waiting.splice(waiting.indexOf(order), 1);
    free = start + 11;
  }
  return orders.map(({ name, express, placed, picked }, index) => {
    const packed = (bench.find(({ order }) => order === index)?.start ?? 0) + 11;
    return {
      name,
      express,
      stops: [
        [placed, placed + 12],
        [picked - 8, picked],
        [picked + 3, packed],
        [packed + 14, packed + 30],
      ],
    };
  });
}

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <TrainGraph label="Orders through the warehouse on 3 December" stations={['Order in', 'Picking', 'Packing', 'Dispatch']} runs={day()} from={480} to={840} at={640} />
    </div>
  );
}
