import type { PieceMeta } from '../kit/meta.ts';
import { StrobeWalk } from './strobe-walk.tsx';

export const meta: PieceMeta = {
  title: 'Strobe walk',
  summary: 'Press play and two measures walk through the weeks, leaving a dot each week, so wide gaps show fast change and bunches a stall.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'connected scatter', 'time', 'speed', 'replay'],
  height: 390,
};

const weeks = [
  [4, 120], [5, 124], [6, 131], [7, 133], [11, 158], [16, 196], [22, 248], [28, 301], [30, 314], [31, 318], [31, 322], [32, 320], [33, 325],
  [37, 318], [43, 322], [50, 331], [57, 352], [59, 392], [56, 434], [50, 468], [43, 486], [40, 491],
].map(([x = 0, y = 0], i) => ({ name: `Week ${i + 1}`, x, y }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 500 }}>
      <StrobeWalk label="Advertising against orders, week by week" data={weeks} measures={['Ads, thousand kr', 'Orders']} />
    </div>
  );
}
