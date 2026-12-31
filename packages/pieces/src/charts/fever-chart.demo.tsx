import type { PieceMeta } from '../kit/meta.ts';
import { FeverChart } from './fever-chart.tsx';

export const meta: PieceMeta = {
  title: 'Fever chart',
  summary: 'This year’s line runs across the band of what is normal for each week, and only the stretches that leave it are ringed in pencil and dated.',
  play: 'load',
  mood: 'quiet',
  tags: ['chart', 'line', 'range', 'anomaly', 'seasonal'],
  height: 360,
};

// Returns per week from early September, against the lowest and highest of the five years before.
const usual = [34, 36, 39, 41, 40, 43, 46, 44, 48, 55, 61, 58, 52, 47, 45, 50];
const now = [36, 34, 40, 43, 41, 63, 67, 47, 46, 57, 60, 62, 30, 28, 44, 53];
const names = ['1 Sep', '8 Sep', '15 Sep', '22 Sep', '29 Sep', '6 Oct', '13 Oct', '20 Oct', '27 Oct', '3 Nov', '10 Nov', '17 Nov', '24 Nov', '1 Dec', '8 Dec', '15 Dec'];
const weeks = names.map((name, index) => ({ name, value: now[index] ?? 0, low: (usual[index] ?? 0) - 8, high: (usual[index] ?? 0) + 8 }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <FeverChart label="Returns per week this autumn" weeks={weeks} unit="returns" />
    </div>
  );
}
