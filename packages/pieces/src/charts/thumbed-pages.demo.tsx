import type { PieceMeta } from '../kit/meta.ts';
import { noise } from '../kit/random.ts';
import { ThumbedPages } from './thumbed-pages.tsx';

export const meta: PieceMeta = {
  title: 'Thumbed pages',
  summary: 'Run a thumb down the page edge and monthly curves riffle past, each one showing faintly through the thin paper of the next.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'line', 'months', 'book', 'compare'],
  height: 320,
};

// A shop that sells warm things: busy in winter, with a sale that moves through each month.
const level = [58, 50, 40, 28, 22, 18, 24, 33, 45, 60, 78, 92];
const names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const months = names.map((name, month) => ({
  name,
  days: Array.from({ length: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month] ?? 30 }, (_, day) => {
    const sale = 22 * Math.exp(-(((day - 6 - ((month * 7) % 19)) / 3) ** 2));
    return Math.round((level[month] ?? 0) * (0.75 + noise(day / 4, month * 3) * 0.55) + sale);
  }),
}));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 440 }}>
      <ThumbedPages label="Orders per day in 2026" months={months} unit="orders" />
    </div>
  );
}
