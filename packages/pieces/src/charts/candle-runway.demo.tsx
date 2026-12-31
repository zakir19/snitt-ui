import type { PieceMeta } from '../kit/meta.ts';
import { CandleRunway } from './candle-runway.tsx';

export const meta: PieceMeta = {
  title: 'Candle runway',
  summary: 'Stock is a candle with a notch for each day of sales, and changing the daily rate respaces the notches and moves the day it runs out.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'stock', 'inventory', 'forecast', 'candle'],
  height: 480,
};

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 380 }}>
      <CandleRunway label="Hand warmers left in stock" stock={420} rate={12} today="2026-12-27" lead={10} unit="hand warmers" />
    </div>
  );
}
